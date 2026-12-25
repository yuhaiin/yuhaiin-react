import { listLANLinkNetworks } from "@/api/inbounds";
import { getNodeExtraInfo } from "@/api/nodes";
import { authorizeTest } from "@/test/auth";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { SWRConfig } from "swr";
import { expect, it, vi } from "vitest";
import { LANLinkInboundForm, LANLinkOutboundForm, LANLinkRuntimeInfo } from "./lan-link-form";

vi.mock("@/api/inbounds", () => ({ listLANLinkNetworks: vi.fn() }));
vi.mock("@/api/nodes", () => ({ getNodeExtraInfo: vi.fn() }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const render = async (host: HTMLElement, onChange: (patch: unknown) => void, value = { networks: [] as string[] }) => {
    const root = createRoot(host);
    await act(async () => root.render(<SWRConfig value={{ provider: () => new Map() }}><LANLinkInboundForm value={value} onChange={onChange} /></SWRConfig>));
    await act(async () => { await Promise.resolve(); });
    return root;
};

it("offers detected networks without sharing any by default and hides credentials", async () => {
    authorizeTest();
    const host = document.createElement("div");
    document.body.append(host);
    vi.mocked(listLANLinkNetworks).mockResolvedValue({ supported: true, items: [{ cidr: "192.168.50.0/24", interface: "eth0", family: "ipv4" }] });
    const onChange = vi.fn();
    const root = await render(host, onChange);
    try {
        const box = host.querySelector('input[type="checkbox"]') as HTMLInputElement;
        expect(box.checked).toBe(false);
        await act(async () => box.click());
        expect(onChange).toHaveBeenCalledWith({ networks: ["192.168.50.0/24"] });
        for (const hidden of ["registration", "privateKey", "coordinator"]) expect(host.innerHTML).not.toContain(hidden);
        expect(host.textContent).toContain("lanLink.autoSubnet");
        expect(host.textContent).toContain("lanLink.publicEndpoint");
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("explains when network detection is unavailable and keeps manual entry", async () => {
    authorizeTest();
    const host = document.createElement("div");
    document.body.append(host);
    vi.mocked(listLANLinkNetworks).mockResolvedValue({ supported: false, reason: "android", items: [] });
    const root = await render(host, vi.fn(), { networks: ["10.0.0.0/24"] });
    try {
        expect(host.textContent).toContain("lanLink.detectionUnsupported");
        expect(host.querySelector("textarea")?.value ?? host.innerHTML).toContain("10.0.0.0/24");
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("shows the outbound's own addresses and the peer path in the node editor", async () => {
    authorizeTest();
    const host = document.createElement("div");
    document.body.append(host);
    vi.mocked(getNodeExtraInfo).mockResolvedValue({ lan_link: {
        pairingId: "ffeeddccbbaa99887766554433221100", state: "connected", postQuantum: true, coordinator: "198.51.100.7:51821",
        localIps: ["10.20.0.3", "fd20::3"], peerIps: ["10.20.0.1", "fd20::1"], listen: "192.168.1.5:40200", peerEndpoint: "203.0.113.9:51821", path: "public",
        peers: [{ name: "Office NAS", addresses: ["10.20.0.4", "fd20::4"], online: true }, { addresses: ["10.20.0.5"], online: false }],
    } });
    const root = createRoot(host);
    try {
        await act(async () => root.render(<SWRConfig value={{ provider: () => new Map() }}><LANLinkRuntimeInfo nodeId="node" /></SWRConfig>));
        await act(async () => { await Promise.resolve(); });
        expect(getNodeExtraInfo).toHaveBeenCalledWith("node");
        for (const text of ["lanLink.linkState.connected", "10.20.0.3, fd20::3", "10.20.0.1, fd20::1", "192.168.1.5:40200", "ffeeddccbbaa", "198.51.100.7:51821", "203.0.113.9:51821", "lanLink.path.public", "lanLink.postQuantum"]) {
            expect(host.textContent).toContain(text);
        }
        const peers = host.querySelector('ul[aria-label="lanLink.peers"]');
        expect(peers?.querySelectorAll("li")).toHaveLength(2);
        expect(peers?.textContent).toContain("Office NAS");
        expect(peers?.textContent).toContain("10.20.0.4, fd20::4");
        expect(peers?.textContent).toContain("lanLink.online");
        expect(peers?.textContent).toContain("lanLink.unnamed");
        expect(peers?.textContent).toContain("peerTunnel.peerState.offline");
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("turns client-to-client on for the gateway", async () => {
    authorizeTest();
    const host = document.createElement("div");
    document.body.append(host);
    vi.mocked(listLANLinkNetworks).mockResolvedValue({ supported: true, items: [] });
    const onChange = vi.fn();
    const root = await render(host, onChange);
    try {
        expect(host.textContent).toContain("lanLink.clientToClient");
        const toggle = host.querySelector('[role="switch"]') as HTMLElement;
        expect(toggle.getAttribute("aria-checked")).toBe("false");
        await act(async () => toggle.click());
        expect(onChange).toHaveBeenCalledWith({ clientToClient: true });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});

it("lets an outbound accept incoming flows", async () => {
    authorizeTest();
    const host = document.createElement("div");
    document.body.append(host);
    const onChange = vi.fn();
    const root = createRoot(host);
    try {
        await act(async () => root.render(<LANLinkOutboundForm value={{ invitation: "lan-link:v1:x", allowIncoming: true }} onChange={onChange} />));
        const toggle = host.querySelector('[role="switch"]') as HTMLElement;
        expect(toggle.getAttribute("aria-checked")).toBe("true");
        await act(async () => toggle.click());
        expect(onChange).toHaveBeenCalledWith({ allowIncoming: false });
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
