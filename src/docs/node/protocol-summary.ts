import { numberValue, stringValue } from "./fields";
import type { NodeProtocol } from "@/contract/node";

type Endpoint = { host?: unknown; port?: unknown; network_interface?: unknown };

function endpointLabel(value?: Endpoint): string {
    const host = stringValue(value?.host);
    const port = numberValue(value?.port);
    return host && port > 0 ? `${host}:${port}` : host;
}

/** One-line description of a step for its collapsed header; empty when nothing identifying is configured. */
export function protocolSummary(protocol: NodeProtocol, labels: { noAuth: string; sharedCredential: string; via: (name: string) => string }): string {
    const config = ((protocol as unknown as Record<string, unknown>)[protocol.type] ?? {}) as Record<string, unknown>;
    const parts: string[] = [];
    if (protocol.type === "fixed" || protocol.type === "fixedv2") {
        const addresses = protocol.type === "fixed" ? [config as Endpoint, ...((config.alternate_host as Endpoint[] | undefined) ?? [])] : ((config.addresses as Endpoint[] | undefined) ?? []);
        const named = addresses.filter(address => stringValue(address.host));
        if (named.length > 0) parts.push(endpointLabel(named[0]) + (named.length > 1 ? ` +${named.length - 1}` : ""));
        const iface = stringValue(named[0]?.network_interface);
        if (iface) parts.push(labels.via(iface));
        return parts.join(" · ");
    }
    const host = stringValue(config.host) || stringValue(config.hostname) || stringValue(config.server) || stringValue(config.servername);
    if (host) parts.push(host);
    const path = stringValue(config.path);
    if (path) parts.push(path);
    if (protocol.type === "direct" && stringValue(config.network_interface)) parts.push(labels.via(stringValue(config.network_interface)));
    if (protocol.type === "socks5" || protocol.type === "http" || protocol.type === "ssh") {
        const user = stringValue(config.user);
        parts.push(protocol.credentialRef ? labels.sharedCredential : user || labels.noAuth);
    }
    return parts.join(" · ");
}
