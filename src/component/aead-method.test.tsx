import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createDefaultInbound, createDefaultTransport } from "@/contract/inbound";
import { createDefaultProtocol, normalizeNode, patchProtocolConfig, type NodeProtocol } from "@/contract/node";
import { InboundEditor } from "@/docs/inbound/editor";
import { NodeEditor } from "@/docs/node/NodeEditor";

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
const select = (label: string) => host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`);
function openSelect(label: string) {
    act(() => { select(label)!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
    return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}
const options = (label: string) => openSelect(label).map(item => item.textContent);
function choose(label: string, option: string) {
    const item = openSelect(label).find(element => element.textContent === option);
    expect(item, `missing option ${option}`).toBeTruthy();
    act(() => { item!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
}

it("offers the hybrid AEAD methods and keeps an unknown saved method", () => {
    mountOutbound(patchProtocolConfig(createDefaultProtocol("aead") as NodeProtocol<"aead">, { crypto_method: "custom" }));
    expect(select("cryptoMethod")!.textContent).toContain("custom");
    choose("cryptoMethod", "XChacha20Poly1305-MLKEM768");
    expect(saved).toMatchObject({ aead: { crypto_method: "XChacha20Poly1305-MLKEM768" } });
});

it("lists a hybrid method on an older Core only when it is already saved", () => {
    core.supported = false;
    const aead = createDefaultProtocol("aead") as NodeProtocol<"aead">;
    mountOutbound(aead);
    expect(options("cryptoMethod")).toEqual(["Chacha20Poly1305", "XChacha20Poly1305"]);
    act(() => root.unmount());
    root = createRoot(host);
    mountOutbound(patchProtocolConfig(aead, { crypto_method: "Chacha20Poly1305-MLKEM768" }));
    expect(select("cryptoMethod")!.textContent).toContain("Chacha20Poly1305-MLKEM768");
});

it("shows the derived REALITY key of an inbound read-only", () => {
    const transport = createDefaultTransport("reality");
    if (transport.type !== "reality") throw new Error("unexpected transport");
    transport.reality.mldsa65Verify = "derived-key";
    act(() => root.render(<InboundEditor inbound={{ ...createDefaultInbound("reality"), transports: [transport] }} onChange={() => {}} />));
    for (const trigger of host.querySelectorAll<HTMLButtonElement>('button[aria-expanded="false"]')) act(() => trigger.click());
    const field = [...host.querySelectorAll<HTMLInputElement>("input")].find(input => input.value === "derived-key");
    expect(field?.readOnly).toBe(true);
});
