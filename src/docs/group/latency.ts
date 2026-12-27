import { type NodeLatencyType } from "@/api/nodes";
import { type NodeLatencyResponse } from "@/contract/node";

const LATENCY_STORAGE_LIMIT = 500;

type NodeIPLatency = NonNullable<NodeLatencyResponse["ip"]>;

type NodeSTUNLatency = NonNullable<NodeLatencyResponse["stun"]>;

type NodeLatencyError = { error: string };

export type NodeLatencyValue = string | NodeIPLatency | NodeSTUNLatency | NodeLatencyError;

export type NodeLatencyState = Partial<Record<NodeLatencyType, NodeLatencyValue>>;

export const latencyActions: Array<{ type: NodeLatencyType; label: string }> = [
    { type: "tcp", label: "TCP Ping" },
    { type: "udp", label: "UDP Ping" },
    { type: "stun", label: "STUN Test" },
    { type: "stun_tcp", label: "STUN TCP Test" },
    { type: "ip", label: "IP Check" },
];

export function latencyText(value: NodeLatencyValue | undefined): string {
    if (!value) return "N/A";
    if (typeof value === "string") return value;
    if (isLatencyError(value)) return value.error;
    if (isIPLatency(value)) {
        return [value.ipv4, value.ipv6].filter(Boolean).join(" / ") || "N/A";
    }
    return value.mapping || value.mappedAddress || value.xorMappedAddress || value.filtering || "N/A";
}

type LatencyDetailKey = "ipv4" | "ipv6" | "mapping" | "filtering" | "mappedAddress" | "xorMappedAddress";

export function latencyDetail(value: NodeLatencyValue | undefined, key: LatencyDetailKey): string {
    if (!value || typeof value === "string" || isLatencyError(value)) return "N/A";
    if (isIPLatency(value)) {
        switch (key) {
            case "ipv4":
                return value.ipv4 || "N/A";
            case "ipv6":
                return value.ipv6 || "N/A";
            default:
                return "N/A";
        }
    }
    switch (key) {
        case "mapping":
            return value.mapping || "N/A";
        case "filtering":
            return value.filtering || "N/A";
        case "mappedAddress":
            return value.mappedAddress || "N/A";
        case "xorMappedAddress":
            return value.xorMappedAddress || "N/A";
        default:
            return "N/A";
    }
}

export function isLatencyError(value: NodeLatencyValue | undefined): value is NodeLatencyError {
    return typeof value === "object" && value !== null && "error" in value;
}

function isIPLatency(value: NodeIPLatency | NodeSTUNLatency): value is NodeIPLatency {
    return "ipv4" in value || "ipv6" in value;
}

function latencyMilliseconds(value: NodeLatencyValue | undefined): number | undefined {
    if (typeof value !== "string") return undefined;
    const match = /^\s*(\d+(?:\.\d+)?)\s*ms\s*$/i.exec(value);
    return match ? Number(match[1]) : undefined;
}

function latencyVariant(value: NodeLatencyValue | undefined): "secondary" | "success" | "warning" | "danger" {
    if (!value) return "secondary";
    if (isLatencyError(value)) return "danger";
    if (typeof value === "string") {
        if (value.trim().toLowerCase() === "n/a") return "secondary";
        if (value.toLowerCase().includes("error")) return "danger";
    }
    const milliseconds = latencyMilliseconds(value);
    if (milliseconds === undefined) return "success";
    if (milliseconds < 200) return "success";
    if (milliseconds <= 1000) return "warning";
    return "danger";
}

export function latencyTextClass(value: NodeLatencyValue | undefined): string {
    if (isLatencyError(value)) return "text-ui-danger";
    if (!value || typeof value !== "string" || value.trim().toLowerCase() === "n/a") return "text-ui-muted";
    if (value.toLowerCase().includes("error")) return "text-ui-danger";
    if (latencyMilliseconds(value) === undefined) return "text-ui-fg";
    return {
        success: "text-ui-success",
        warning: "text-ui-warning",
        danger: "text-ui-danger",
        secondary: "text-ui-muted",
    }[latencyVariant(value)];
}

export function latencyResultValue(result: NodeLatencyResponse): NodeLatencyValue {
    if (!result.ok) return { error: result.error || "error" };
    if (result.latencyMs !== undefined) return `${result.latencyMs}ms`;
    if (result.ip) return result.ip;
    if (result.stun) return result.stun;
    return "ok";
}

export function isEmptyLatency(value: NodeLatencyValue | undefined): boolean {
    if (value === undefined || value === null) return true;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return !normalized || normalized === "n/a" || normalized === "該当なし";
    }
    return false;
}

export function pruneLatencyMap(
    current: Record<string, NodeLatencyState>,
    keepIds: Iterable<string>,
    limit = LATENCY_STORAGE_LIMIT,
): Record<string, NodeLatencyState> {
    const keep = new Set(keepIds);
    const next: Record<string, NodeLatencyState> = {};
    for (const id of keep) {
        if (current[id]) next[id] = current[id];
    }
    if (Object.keys(next).length <= limit) {
        const currentIds = Object.keys(current);
        if (currentIds.length === Object.keys(next).length && currentIds.every((id) => next[id] === current[id])) {
            return current;
        }
        return next;
    }

    const entries = Object.entries(next);
    entries.sort(([a], [b]) => a.localeCompare(b));
    return Object.fromEntries(entries.slice(-limit));
}

export function clearBusyLatency(
    current: Record<string, Partial<Record<NodeLatencyType, boolean>>>,
    id: string,
    type: NodeLatencyType,
): Record<string, Partial<Record<NodeLatencyType, boolean>>> {
    const node = current[id];
    if (!node || !(type in node)) return current;

    const nextNode = { ...node };
    delete nextNode[type];
    const next = { ...current };
    if (Object.keys(nextNode).length === 0) delete next[id];
    else next[id] = nextNode;
    return next;
}

export function pruneBusyLatency(
    current: Record<string, Partial<Record<NodeLatencyType, boolean>>>,
    keepIds: Iterable<string>,
): Record<string, Partial<Record<NodeLatencyType, boolean>>> {
    const keep = new Set(keepIds);
    const entries = Object.entries(current).filter(([id]) => keep.has(id));
    if (entries.length === Object.keys(current).length) {
        return current;
    }
    return Object.fromEntries(entries);
}
