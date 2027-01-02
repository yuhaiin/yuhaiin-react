import type { Go } from "@/api/generated-contracts";
import { base64ToBytes } from "@/common/base64";
import { textToBase64 } from "@/common/x509";

export type NodeOrigin = "reserve" | "remote" | "manual";
/** Nodes saved without a group are listed under the backend's "manual" group. */
export const nodeGroupName = (node: { group?: string }) => node.group || "manual";
export type NodeProtocolType = Go.node.Protocol["type"];
export type EmptyNodeProtocolConfig = { readonly __emptyProtocolConfig?: never };
export type ShadowsocksConfig = Partial<Go.node.Shadowsocks>;
export type ShadowsocksrConfig = Partial<Go.node.Shadowsocksr>;
export type VmessConfig = Partial<Go.node.Vmess>;
export type VlessConfig = Partial<Go.node.Vless>;
export type WebsocketConfig = Partial<Go.node.Websocket>;
export type Hysteria2Config = Omit<Partial<Go.node.Hysteria2>, "tls"> & { tls?: TLSConfig };
export type QuicConfig = Omit<Partial<Go.node.Quic>, "tls"> & { tls?: TLSConfig };
export type ObfsHTTPConfig = Partial<Go.node.ObfsHTTP>;
export type TrojanConfig = Partial<Go.node.Trojan>;
export type FixedAddressConfig = Partial<Go.node.FixedAddress>;
export type FixedConfig = Omit<Partial<Go.node.Fixed>, "alternate_host"> & { alternate_host?: FixedAddressConfig[] };
export type FixedV2Config = Omit<Partial<Go.node.FixedV2>, "addresses"> & { addresses?: FixedAddressConfig[] };
export type Socks5Config = Partial<Go.node.Socks5>;
export type SSHConfig = Partial<Go.node.SSH>;
export type HTTPConfig = Partial<Go.node.HTTP>;
export type YuubinsyaConfig = Partial<Go.node.Yuubinsya>;
export type ConcurrencyConfig = Partial<Go.node.Concurrency>;
export type RealityConfig = Partial<Go.node.Reality>;
export type TLSConfig = Partial<Go.node.TLS>;
export type CertificateConfig = Partial<Go.node.Certificate>;
export type ServerTLSConfig = Partial<Go.node.ServerTLS>;
export type TLSTerminationConfig = { tls?: ServerTLSConfig };
export type WireguardPeerConfig = Partial<Go.node.WireguardPeer>;
export type IKEv2Config = Partial<Go.node.IKEv2>;
export type AnyConnectConfig = Partial<Go.node.AnyConnect>;
export type SSTPConfig = Partial<Go.node.SSTP>;
export type FortinetConfig = Partial<Go.node.Fortinet>;
export type AmneziaWGConfig = Omit<Partial<Go.node.AmneziaWG>, "peers"> & { peers?: WireguardPeerConfig[] };
export type NebulaConfig = Partial<Go.node.Nebula>;
export type ZeroTierConfig = Omit<Partial<Go.node.ZeroTier>, 'moons'> & { moons?: Go.node.ZeroTierMoon[] };
export type WireguardConfig = Omit<Partial<Go.node.Wireguard>, "peers"> & { peers?: WireguardPeerConfig[] };
export type GlobalProtectConfig = Partial<Go.node.GlobalProtect>;
export type L2TPConfig = Partial<Go.node.L2TP>;
export type L2TPv3Config = Partial<Go.node.L2TPv3>;
export type L2TPInfo = Go.node.L2TPInfo;
export type OpenVPNConfig = Partial<Go.node.OpenVPN>;
export type SoftEtherConfig = Omit<Partial<Go.node.SoftEther>, "auth_type"> & { auth_type?: "password" | "certificate" };
export type NodeExtraInfo = Go.node.NodeExtraInfo;
export type GlobalProtectInfo = Go.node.GlobalProtectInfo;
export type OpenVPNInfo = Go.node.OpenVPNInfo;
export type TailscaleConfig = Partial<Go.node.Tailscale>;
export type SetConfig = Partial<Go.node.Set>;
export type HTTPMockConfig = Partial<Go.node.HTTPMock>;
export type AEADConfig = Partial<Go.node.AEAD>;
export type NodeIPVersion = "auto" | "ipv4" | "ipv6";
export type NetworkSplitConfig = { tcp?: NodeProtocol; udp?: NodeProtocol };
export type CloudflareWarpMasqueConfig = Omit<Partial<Go.node.CloudflareWarpMasque>, "endpoint"> & { endpoint?: string[] };
export type MasqueConfig = Partial<Go.node.Masque>;
export type PointAsEndpointConfig = Partial<Go.node.PointAsEndpoint>;

export type NodeProtocolConfigByType = {
  shadowsocks: ShadowsocksConfig;
  shadowsocksr: ShadowsocksrConfig;
  vmess: VmessConfig;
  websocket: WebsocketConfig;
  hysteria2: Hysteria2Config;
  quic: QuicConfig;
  obfs_http: ObfsHTTPConfig;
  trojan: TrojanConfig;
  simple: FixedConfig;
  none: EmptyNodeProtocolConfig;
  socks5: Socks5Config;
  ssh: SSHConfig;
  http: HTTPConfig;
  direct: { network_interface?: string };
  reject: EmptyNodeProtocolConfig;
  yuubinsya: YuubinsyaConfig;
  http2: ConcurrencyConfig;
  reality: RealityConfig;
  tls: TLSConfig;
  ikev2: IKEv2Config;
  anyconnect: AnyConnectConfig;
  sstp: SSTPConfig;
  fortinet: FortinetConfig;
  amneziawg: AmneziaWGConfig;
  nebula: NebulaConfig;
  zerotier: ZeroTierConfig;
  wireguard: WireguardConfig;
  lan_link: Partial<Go.transport.LANLink>;
  openvpn: OpenVPNConfig;
  l2tp: L2TPConfig;
  l2tpv3: L2TPv3Config;
  globalprotect: GlobalProtectConfig;
  softether: SoftEtherConfig;
  mux: ConcurrencyConfig;
  drop: EmptyNodeProtocolConfig;
  vless: VlessConfig;
  bootstrap_dns_warp: EmptyNodeProtocolConfig;
  tailscale: TailscaleConfig;
  set: SetConfig;
  tls_termination: TLSTerminationConfig;
  http_mock: HTTPMockConfig;
  aead: AEADConfig;
  fixed: FixedConfig;
  network_split: NetworkSplitConfig;
  cloudflare_warp_masque: CloudflareWarpMasqueConfig;
  masque: MasqueConfig;
  proxy: EmptyNodeProtocolConfig;
  fixedv2: FixedV2Config;
  point_as_endpoint: PointAsEndpointConfig;
};

export type NodeProtocolConfig<T extends NodeProtocolType = NodeProtocolType> = NodeProtocolConfigByType[T];

export type NodeProtocol<T extends NodeProtocolType = NodeProtocolType> = {
  [K in T]: { type: K; credentialRef?: string } & { [P in K]: NodeProtocolConfigByType[P] }
}[T];

export type Node = Omit<Go.node.Node, "origin" | "chain"> & {
  origin: NodeOrigin;
  chain: NodeProtocol[];
};
export type NodeList = { items: Node[]; page: Go.route.Page };
export type NodeLatencyResponse = Go.node.LatencyResponse;
export type NodeLatencyRequest = Partial<Omit<Go.node.LatencyRequest, "type">> & {
  type: "tcp" | "udp" | "doq" | "ip" | "stun" | "stun_tcp";
};

export function createDefaultProtocol<T extends NodeProtocolType = "direct">(type?: T): NodeProtocol<T> {
  const protocolType = type ?? ("direct" as T);
  return protocolWithConfig(protocolType, defaultProtocolConfig(protocolType));
}

export function createDefaultNode(group = "manual"): Node {
  const id = createID();
  return {
    id,
    name: "new-node",
    group,
    origin: "manual",
    enabled: true,
    chain: [createDefaultProtocol("direct")],
  };
}

export function normalizeProtocol(value: unknown): NodeProtocol {
  const type = normalizeProtocolType(protocolObject(value)?.type) ?? findProtocolType(value) ?? "direct";
  const protocol = protocolWithConfig(type, protocolObject(value)?.[type]);
  const ref = protocolObject(value)?.credentialRef;
  return typeof ref === 'string' && ref ? { ...protocol, credentialRef: ref } : protocol;
}

export function normalizeNode(value: Partial<Node> | undefined): Node {
  const node = value ?? {};
  const ipVersion: NodeIPVersion = node.ip_version === "ipv4" || node.ip_version === "ipv6"
    ? node.ip_version
    : "auto";
  return {
    id: node.id ?? createID(),
    name: node.name ?? "new-node",
    group: node.group ?? "manual",
    origin: node.origin ?? "manual",
    enabled: node.enabled ?? true,
    chain: Array.isArray(node.chain) && node.chain.length > 0
      ? node.chain.map((item) => normalizeProtocol(item))
      : [createDefaultProtocol("direct")],
    ...(ipVersion === "auto" ? {} : { ip_version: ipVersion }),
    ...(node.latency ? { latency: { ...node.latency } } : {}),
    ...(node.autoConnect ? { autoConnect: true } : {}),
  };
}

export function getProtocolConfig<T extends NodeProtocolType>(protocol: NodeProtocol<T>): NodeProtocolConfig<T> {
  return protocol[protocol.type] as NodeProtocolConfig<T>;
}

export function patchProtocolConfig<T extends NodeProtocolType>(
  protocol: NodeProtocol<T>,
  patch: Partial<NodeProtocolConfig<T>>,
): NodeProtocol<T> {
  return { ...protocolWithConfig(protocol.type, { ...getProtocolConfig(protocol), ...patch }), ...(protocol.credentialRef ? { credentialRef: protocol.credentialRef } : {}) };
}

export function protocolWithConfig<T extends NodeProtocolType>(type: T, value: unknown): NodeProtocol<T> {
  const config = normalizeProtocolConfig(type, value);
  return { type, [type]: config } as NodeProtocol<T>;
}

export function normalizeProtocolConfig<T extends NodeProtocolType>(type: T, value: unknown): NodeProtocolConfig<T> {
  const object = objectValue(value);
  const config = object ?? defaultProtocolConfig(type);
  switch (type) {
    case "network_split":
      return {
        tcp: object?.tcp ? normalizeProtocol(object.tcp) : undefined,
        udp: object?.udp ? normalizeProtocol(object.udp) : undefined,
      } as NodeProtocolConfig<T>;
    case "tls":
      return normalizeTLS(config as { [key: string]: unknown }) as NodeProtocolConfig<T>;
    case "hysteria2":
    case "quic": {
      const merged = normalizeObjectWithDefaults(defaultProtocolConfig(type), config) as { tls?: unknown };
      return { ...merged, tls: normalizeTLS(objectValue(merged.tls) ?? {}) } as NodeProtocolConfig<T>;
    }
    default:
      return normalizeObjectWithDefaults(defaultProtocolConfig(type), config) as NodeProtocolConfig<T>;
  }
}

/** Older Cores return `ca_cert` as a list of PEM texts; it is edited as one bundle. */
function normalizeTLS(value: { [key: string]: unknown }): TLSConfig {
  if (!Array.isArray(value.ca_cert)) return value;
  const texts = value.ca_cert.map(item => new TextDecoder().decode(base64ToBytes(item)).trimEnd()).filter(Boolean);
  return { ...value, ca_cert: texts.length > 0 ? textToBase64(texts.join("\n") + "\n") : "" };
}

/**
 * The form in which a node is saved. Every Core reads it: older ones pass
 * traffic through a TLS step without `enable: true`, and need `ca_cert` as a list.
 */
export function nodeRequest(node: Node): object {
  const tls = (value: TLSConfig = {}) => ({ enable: true, ...value, ca_cert: value.ca_cert ? [value.ca_cert] : [] });
  const protocol = (item: NodeProtocol): object => {
    switch (item.type) {
      case "tls":
        return { ...item, tls: tls(item.tls) };
      case "hysteria2":
        return { ...item, hysteria2: { ...item.hysteria2, tls: tls(item.hysteria2.tls) } };
      case "quic":
        return { ...item, quic: { ...item.quic, tls: tls(item.quic.tls) } };
      case "network_split":
        return { ...item, network_split: {
          tcp: item.network_split.tcp && protocol(item.network_split.tcp),
          udp: item.network_split.udp && protocol(item.network_split.udp),
        } };
      default:
        return item;
    }
  };
  const normalized = normalizeNode(node);
  return { ...normalized, chain: normalized.chain.map(protocol) };
}

function defaultProtocolConfig<T extends NodeProtocolType>(type: T): NodeProtocolConfig<T> {
  switch (type) {
    case "network_split":
      return { tcp: createDefaultProtocol("direct"), udp: createDefaultProtocol("direct") } as NodeProtocolConfig<T>;
    case "tls":
      return {} as NodeProtocolConfig<T>;
    case "hysteria2":
      return { host: "", auth: "", tls: {}, upload_bps: 0, download_bps: 0 } as NodeProtocolConfig<T>;
    case "quic":
      return { tls: {} } as NodeProtocolConfig<T>;
    case "tls_termination":
      return { tls: {} } as NodeProtocolConfig<T>;
    case "masque":
      return { endpoint: "", url: "https://example.com/.well-known/masque/ip/*/*/", local_addresses: [], mtu: 1280, transport: "h3" } as MasqueConfig as NodeProtocolConfig<T>;
    case "fixedv2":
      return { addresses: [] } as NodeProtocolConfig<T>;
    case "ssh":
      return { user: "", password: "", private_key: "", private_key_passphrase: "", host_key: "", keep_alive_seconds: 0 } as NodeProtocolConfig<T>;
    case "ikev2":
      return { gateway: "", local_id: "", psk: "", tcp: false } as NodeProtocolConfig<T>;
    case "anyconnect":
      return { gateway: "", username: "", password: "", disable_dtls: false, insecure_skip_verify: false } as NodeProtocolConfig<T>;
    case "sstp":
      return { gateway: "", username: "", password: "", insecure_skip_verify: false } as NodeProtocolConfig<T>;
    case "fortinet":
      return { gateway: "", username: "", password: "", realm: "", disable_dtls: false, insecure_skip_verify: false } as NodeProtocolConfig<T>;
    case "amneziawg":
      return { endpoint: [], peers: [], mtu: 1400 } as unknown as NodeProtocolConfig<T>;
    case "nebula":
      return { config_yaml: "" } as NodeProtocolConfig<T>;
    case "zerotier":
      return { network_id: "", identity: "", listen: "", moons: [], low_bandwidth: false } as NodeProtocolConfig<T>;
    case "lan_link":
      return { invitation: "" } as NodeProtocolConfig<T>;
    case "wireguard":
      return { endpoint: [], peers: [] } as unknown as NodeProtocolConfig<T>;
    case "globalprotect":
      return { gateway: "", username: "", password: "", insecure_skip_verify: false, use_esp: false, mtu: 0 } as NodeProtocolConfig<T>;
    case "l2tp":
      return { gateway: "", username: "", password: "", auth_type: "auto", ipv6: false, auto_reconnect: false, mtu: 1400 } as NodeProtocolConfig<T>;
    case "l2tpv3":
      return { gateway: "", static: false, sublayer: true, auto_reconnect: false, mtu: 1400 } as NodeProtocolConfig<T>;
    case "openvpn":
      return { gateway: "", network: "udp", username: "", password: "", insecure_skip_verify: false, auto_reconnect: false, mtu: 0, renegotiate_seconds: 3600 } as NodeProtocolConfig<T>;
    case "softether":
      return { gateway: "", username: "", hub: "DEFAULT", auth_type: "password", password: "", insecure_skip_verify: false, auto_reconnect: true, udp_acceleration: false, mtu: 1400 } as NodeProtocolConfig<T>;
    case "set":
      return { nodes: [] } as NodeProtocolConfig<T>;
    case "none":
    case "reject":
    case "drop":
    case "bootstrap_dns_warp":
    case "proxy":
      return {} as NodeProtocolConfig<T>;
    default:
      return {} as NodeProtocolConfig<T>;
  }
}

type ProtocolObject = {
  type?: unknown;
  credentialRef?: unknown;
} & {
  [K in NodeProtocolType]?: unknown;
};

function protocolObject(value: unknown): ProtocolObject | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as ProtocolObject;
}

function objectValue(value: unknown): { [key: string]: unknown } | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return value as { [key: string]: unknown };
}

function normalizeObjectWithDefaults<T extends object>(defaults: T, value: { [key: string]: unknown }): T {
  return { ...defaults, ...value };
}

function createID(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === "function") {
    return randomUUID.call(globalThis.crypto);
  }

  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function findProtocolType(value: unknown): NodeProtocolType | undefined {
  const object = protocolObject(value);
  if (!object) return undefined;
  for (const key of protocolTypes) {
    if (object[key] !== undefined) return key;
  }
  return undefined;
}

function normalizeProtocolType(value: unknown): NodeProtocolType | undefined {
  return typeof value === "string" && protocolTypes.includes(value as NodeProtocolType)
    ? value as NodeProtocolType
    : undefined;
}

export const protocolTypes: NodeProtocolType[] = [
  "shadowsocks",
  "shadowsocksr",
  "vmess",
  "websocket",
  "hysteria2",
  "quic",
  "obfs_http",
  "trojan",
  "simple",
  "none",
  "socks5",
  "ssh",
  "http",
  "direct",
  "reject",
  "yuubinsya",
  "http2",
  "reality",
  "tls",
  "ikev2",
  "anyconnect",
  "sstp",
  "fortinet",
  "amneziawg",
  "nebula",
  "zerotier",
  "wireguard",
  "lan_link",
  "openvpn",
  "l2tp",
  "l2tpv3",
  "globalprotect",
  "softether",
  "mux",
  "drop",
  "vless",
  "bootstrap_dns_warp",
  "tailscale",
  "set",
  "tls_termination",
  "http_mock",
  "aead",
  "fixed",
  "network_split",
  "cloudflare_warp_masque",
  "masque",
  "proxy",
  "fixedv2",
  "point_as_endpoint",
];

export type Selector = Go.node.Selector;
