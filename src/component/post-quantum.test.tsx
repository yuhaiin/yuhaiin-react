import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createDefaultInbound, createDefaultTransport, selectInboundProtocol, type Inbound } from "@/contract/inbound";
import { createDefaultProtocol, normalizeNode, patchProtocolConfig, type NodeProtocol } from "@/contract/node";
import { InboundEditor } from "@/docs/inbound/editor";
import { NodeEditor } from "@/docs/node/NodeEditor";
import { GatewayEditor, UpstreamEditor } from "@/docs/gateway/resources";
import { newGateway, newUpstream, type Gateway, type Upstream } from "@/contract/gateway";

const core = vi.hoisted(() => ({ supported: true }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string, options?: { method?: string }) => options?.method ?? key }) }));
vi.mock("@/hooks/use-backend-capability", () => ({
    useBackendCapability: () => core.supported,
    RequireBackendCapability: ({ children }: { children: ReactNode }) => core.supported ? children : "frontendRequiresNewCore",
}));

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
    core.supported = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

let saved: NodeProtocol;
function Outbound({ initial }: { initial: NodeProtocol }) {
    const [value, setValue] = useState(initial);
    const noop = () => {};
    return <NodeEditor value={normalizeNode({ chain: [value] })} editable groups={[]} onChange={noop}
        onProtocolChange={(_, next) => { saved = next; setValue(next); }}
        onMoveProtocol={noop} onRemoveProtocol={noop} onAddProtocol={noop} />;
}
const mountOutbound = (initial: NodeProtocol) => act(() => root.render(<Outbound initial={initial} />));
const toggle = (label: string) => [...host.querySelectorAll<HTMLButtonElement>('[role="switch"]')].find(item => item.textContent?.includes(label))!;
const select = (label: string) => host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
function choose(label: string, option: string) {
    act(() => { select(label)!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
    const item = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(element => element.textContent === option);
    expect(item, `missing option ${option}`).toBeTruthy();
    act(() => { item!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
}

it.each([["ikev2", "post_quantum"], ["masque", "pq_mode"], ["cloudflare_warp_masque", "pq_mode"]] as const)("saves the %s mode and drops it again for the default", (type, field) => {
    mountOutbound(createDefaultProtocol(type));
    choose("pqMode", "pqModeRequire");
    expect(saved).toMatchObject({ [type]: { [field]: "require" } });
    choose("pqMode", "pqModePrefer");
    expect(JSON.stringify(saved)).not.toContain(field);
});

it.each(["wireguard", "amneziawg"] as const)("requires preshared keys for %s", (type) => {
    mountOutbound(createDefaultProtocol(type));
    act(() => toggle("requirePreSharedKey").click());
    expect(saved).toMatchObject({ [type]: { requirePreSharedKey: true } });
});

it("requires post-quantum REALITY only with a verify key", () => {
    const reality = createDefaultProtocol("reality") as NodeProtocol<"reality">;
    mountOutbound(reality);
    expect(toggle("realityRequirePQ").disabled).toBe(true);
    act(() => root.unmount());
    root = createRoot(host);
    mountOutbound(patchProtocolConfig(reality, { mldsa65_verify: "key" }));
    act(() => toggle("realityRequirePQ").click());
    expect(saved).toMatchObject({ reality: { require_pq: true, mldsa65_verify: "key" } });
});

it("offers the hybrid AEAD methods and keeps an unknown saved method", () => {
    mountOutbound(patchProtocolConfig(createDefaultProtocol("aead") as NodeProtocol<"aead">, { crypto_method: "custom" }));
    expect(select("cryptoMethod")!.textContent).toContain("custom");
    choose("cryptoMethod", "XChacha20Poly1305-MLKEM768");
    expect(saved).toMatchObject({ aead: { crypto_method: "XChacha20Poly1305-MLKEM768" } });
});

it("hides settings an older Core would ignore, unless they are already set", () => {
    core.supported = false;
    const ikev2 = createDefaultProtocol("ikev2") as NodeProtocol<"ikev2">;
    mountOutbound(ikev2);
    expect(select("pqMode")).toBeNull();
    expect(host.textContent).toContain("frontendRequiresNewCore");
    act(() => root.unmount());
    root = createRoot(host);
    mountOutbound(patchProtocolConfig(ikev2, { post_quantum: "require" }));
    expect(select("pqMode")!.textContent).toContain("pqModeRequire");
});

it("edits the inbound settings and shows the derived REALITY key read-only", () => {
    let inbound: Inbound = selectInboundProtocol(createDefaultInbound("wg"), "wireguard");
    act(() => root.render(<InboundEditor inbound={inbound} onChange={(next) => { inbound = next; }} />));
    act(() => toggle("requirePreSharedKey").click());
    expect(inbound.protocol).toMatchObject({ wireguard: { requirePreSharedKey: true } });

    const transport = createDefaultTransport("reality");
    if (transport.type !== "reality") throw new Error("unexpected transport");
    transport.reality.mldsa65Verify = "derived-key";
    act(() => root.unmount());
    root = createRoot(host);
    act(() => root.render(<InboundEditor inbound={{ ...createDefaultInbound("reality"), transports: [transport] }} onChange={() => {}} />));
    for (const trigger of host.querySelectorAll<HTMLButtonElement>('button[aria-expanded="false"]')) act(() => trigger.click());
    const field = [...host.querySelectorAll<HTMLInputElement>("input")].find(input => input.value === "derived-key");
    expect(field?.readOnly).toBe(true);
});

it("offers the Gateway mode only where TLS is used and clears it with TLS termination", () => {
    const config = { revision: 1, gateways: [], rules: [], upstreams: [], interceptions: [], filterLists: [] };
    let gateway: Gateway = { ...newGateway(), tlsMode: "termination" };
    const render = () => act(() => root.render(<GatewayEditor minimal item={gateway} config={config} change={(next) => { gateway = next; }} />));
    render();
    choose("pqMode", "pqModeRequire");
    expect(gateway.pqMode).toBe("require");
    render();
    choose("tlsMode", "off");
    expect(gateway).toMatchObject({ tlsMode: "off", pqMode: undefined });

    let pool: Upstream = { ...newUpstream(), backends: [{ url: "http://backend.example", weight: 1 }] };
    const renderPool = () => act(() => root.render(<UpstreamEditor item={pool} change={(next) => { pool = next; }} />));
    renderPool();
    expect(select("pqMode")).toBeNull();
    pool = { ...pool, backends: [{ url: "https://backend.example", weight: 1 }] };
    renderPool();
    choose("pqMode", "pqModeRequire");
    expect(pool.pqMode).toBe("require");
});
