import type { Go } from "@/api/generated-contracts";
import { createID } from "@/common/id";

export type Action = Go.gateway.Action;
export type Condition = Go.gateway.Condition;

// Earlier backends number each resource and reject a save which changes the
// number. Current ones use only the revision of the document.
type Numbered = { revision?: number };
export type Rule = Go.gateway.Rule & Numbered;
export type Upstream = Go.gateway.Upstream & Numbered;

// The editor works on one list per kind of resource: a policy or pool can then
// be edited, moved and looked up without walking its Gateway.
export type Gateway = Pick<Go.gateway.Gateway, "id" | "name" | "enabled" | "rejectWhenDisabled" | "debug" | "maxBodyBytes">
  & Required<Pick<Go.gateway.Listener, "listen" | "allowedSources" | "tlsMode" | "certificateFile" | "keyFile">>
  & Pick<Go.gateway.Listener, "managedCertificateIds" | "acmeHttp01"> & Numbered
  & { ruleIds: string[]; default: Action };
export type Interception = Go.gateway.Interception & { gatewayId: string };
export type FilterList = Go.gateway.FilterList & Numbered & { gatewayId: string };
export interface Config {
  revision: number;
  gateways: Gateway[];
  rules: Rule[];
  upstreams: Upstream[];
  interceptions: Interception[];
  filterLists: FilterList[];
}
export type Headers = Record<string, string[]>;

export const newAction = (type = "block"): Action => ({
  type,
  status: type === "block" ? 403 : type === "redirect" ? 302 : 200,
  outbound: { type: "inherit_route" },
  preserveHost: false,
  rewrite: {},
});
export const newGateway = (): Gateway => ({
  id: createID(),
  name: "",
  enabled: false,
  debug: false,
  listen: "127.0.0.1:8080",
  allowedSources: [],
  tlsMode: "off",
  certificateFile: "",
  keyFile: "",
  ruleIds: [],
  default: newAction(),
  maxBodyBytes: 0,
});
export const newInterception = (gatewayId: string, mode = "off"): Interception => ({
  gatewayId, mode, domains: [], excludeDomains: [], ports: [], sources: [],
  processes: [], unknownTls: "passthrough",
});
export const newRule = (): Rule => ({
  id: createID(),
  name: "",
  enabled: true,
  priority: 100,
  match: { field: "path", operator: "prefix", values: ["/"] },
  action: newAction(),
});
export const newUpstream = (): Upstream => ({
  id: createID(),
  name: "",
  backends: [{ url: "http://127.0.0.1:3000", weight: 1 }],
  balance: "round_robin",
  outbound: { type: "inherit_route" },
  connectTimeoutMs: 10000,
  idleTimeoutMs: 90000,
  requestTimeoutMs: 0,
  streamIdleTimeoutMs: 0,
  maxConnections: 0,
  maxConcurrent: 0,
  requestsPerSecond: 0,
  burst: 1,
  healthIntervalMs: 10000,
  failureThreshold: 3,
  recoveryMs: 30000,
  retries: 0,
});
export const words = (value: string): string[] =>
  value.split(/[\s,]+/).filter(Boolean);
// Delete references in the same atomic draft as their owner.
export function deleteGateway(config: Config, id: string): Config {
  return {
    ...config,
    gateways: config.gateways.filter((g) => g.id !== id),
    interceptions: config.interceptions.filter((i) => i.gatewayId !== id),
    filterLists: config.filterLists.filter((f) => f.gatewayId !== id),
  };
}
export function deleteRule(config: Config, id: string): Config {
  return {
    ...config,
    rules: config.rules.filter((r) => r.id !== id),
    gateways: config.gateways.map((g) => ({
      ...g,
      ruleIds: g.ruleIds.filter((rule) => rule !== id),
    })),
  };
}
export function upstreamInUse(config: Config, id: string): boolean {
  return [
    ...config.rules.map((r) => r.action),
    ...config.gateways.map((g) => g.default),
  ].some((action) => action.type === "reverse_proxy" && action.upstream === id);
}

// The document that the backend stores: each Gateway holds its own resources.
export type GatewayWorkspaceDocument = Go.gateway.Config;

export function flattenWorkspace(document: GatewayWorkspaceDocument): Config {
  return {
    revision: document.revision,
    gateways: document.gateways.map((item) => ({
      id: item.id,
      name: item.name,
      enabled: item.enabled,
      rejectWhenDisabled: item.rejectWhenDisabled,
      debug: item.debug,
      revision: (item as Numbered).revision,
      listen: item.listener?.listen ?? "",
      allowedSources: item.listener?.allowedSources ?? [],
      tlsMode: item.listener?.tlsMode ?? "off",
      certificateFile: item.listener?.certificateFile ?? "",
      keyFile: item.listener?.keyFile ?? "",
      managedCertificateIds: item.listener?.managedCertificateIds,
      acmeHttp01: item.listener?.acmeHttp01,
      ruleIds: item.policies.map((rule) => rule.id),
      default: item.fallback,
      maxBodyBytes: item.maxBodyBytes,
    })),
    rules: document.gateways.flatMap((item) => item.policies),
    upstreams: document.gateways.flatMap((item) => item.backendPools),
    interceptions: document.gateways.flatMap((item) =>
      item.interception ? [{ ...item.interception, gatewayId: item.id }] : []),
    filterLists: document.gateways.flatMap((item) =>
      item.filters.map((filter) => ({ ...filter, gatewayId: item.id }))),
  };
}

function withoutOwner<T extends { gatewayId: string }>({ gatewayId: _owner, ...value }: T) {
  return value;
}

export function groupWorkspace(config: Config): GatewayWorkspaceDocument {
  return {
    version: 2,
    revision: config.revision,
    gateways: config.gateways.map((gateway) => {
      const policies = gateway.ruleIds.map((id) => config.rules.find((rule) => rule.id === id))
        .filter((rule): rule is Rule => Boolean(rule));
      const poolIDs = new Set([gateway.default, ...policies.map((rule) => rule.action)]
        .filter((action) => action.type === "reverse_proxy")
        .map((action) => action.upstream));
      const interception = config.interceptions.find((item) => item.gatewayId === gateway.id);
            return {
        id: gateway.id,
        name: gateway.name,
        enabled: gateway.enabled,
        rejectWhenDisabled: gateway.rejectWhenDisabled,
        debug: gateway.debug,
        ...(gateway.revision === undefined ? {} : { revision: gateway.revision }),
        listener: gateway.listen ? {
          listen: gateway.listen,
          allowedSources: gateway.allowedSources,
          tlsMode: gateway.tlsMode,
          certificateFile: gateway.certificateFile,
          keyFile: gateway.keyFile,
          managedCertificateIds: gateway.managedCertificateIds,
          acmeHttp01: gateway.acmeHttp01,
        } : undefined,
        policies,
        backendPools: config.upstreams.filter((pool) => poolIDs.has(pool.id)),
        interception: interception && withoutOwner(interception),
        filters: config.filterLists.filter((filter) => filter.gatewayId === gateway.id).map(withoutOwner),
        fallback: gateway.default,
        maxBodyBytes: gateway.maxBodyBytes,
      };
    }),
  };
}
