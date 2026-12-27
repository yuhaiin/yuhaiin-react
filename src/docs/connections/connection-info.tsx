import { MatchTraceTree } from "./match-trace-view";
import { ConnectionActions } from './connection-actions';
import { resourceLink } from './actions';
import { getConnectionMatchTrace } from "@/api/connections";
import { DataListCustomItem, DataListItem, DataSection } from "@/component/v2/datalist";
import type { Connection, MatchHistoryEntry } from "@/contract/connection";
import { clsx } from "clsx";
import { Check, ChevronDown, ChevronRight, X } from "lucide-react";
import React, { FC, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export const ConnectionInfo: FC<{
    value: Connection;
    startContent?: React.ReactNode;
    endContent?: React.ReactNode;
    showNodeModal?: (id: string) => void;
}> = ({ value, startContent, endContent, showNodeModal }) => {
    const { t } = useTranslation(["connections", "common"]);
    const pointLabel = value.nodeName || value.nodeId || value.outbound;
    const pointId = value.nodeId;
    const linked = (path: string, key: string, id: string, text: string) => id ? <a className="text-ui-primary underline underline-offset-2" href={resourceLink(path, key, id)}>{text || id}</a> : text;
    const display = (value?: string) => value ? value.split("_").join(" ").toUpperCase() : "";
    const label = (key: string) => t(`detail.${key}`, { defaultValue: key });
    const hasValue = (next: React.ReactNode) => next !== undefined && next !== null && next !== "";
    const renderRows = (rows: { label: string; value?: React.ReactNode | null }[]) => rows
        .filter(row => hasValue(row.value))
        .map(row => <DataListItem key={row.label} label={label(row.label)} value={row.value} />);

    const basicRows = renderRows([
        { label: "Id", value: value.id },
        { label: "Addr", value: value.addr },
        { label: "Geo", value: value.geo },
        { label: "Mode", value: display(value.mode) },
        { label: "Type", value: display(value.network?.connType) },
        { label: "UnderlyingType", value: display(value.network?.underlyingType) },
        { label: "Protocol", value: value.protocol },
        { label: "Component", value: value.component },
    ]);
    const pathRows = renderRows([
        { label: "Inbound", value: linked("/docs/inbound", "inbound", value.inboundId, value.inboundName || value.inbound) },
        { label: "InboundAddr", value: value.inbound },
        { label: "Source", value: value.source },
        { label: "Interface", value: value.interface },
        { label: "LocalAddr", value: value.localAddr },
        { label: "RemoteAddr", value: value.outbound },
        { label: "RemoteGeo", value: value.outboundGeo },
        { label: "Destination", value: value.destination },
        {
            label: "Point",
            value: showNodeModal && pointId
                ? <a href="#" onClick={(event) => { event.preventDefault(); showNodeModal(pointId); }}>{pointLabel}</a>
                : linked("/docs/group", "node", pointId, pointLabel),
        },
    ]);
    const routeRows = renderRows([
        { label: "FakeIP", value: value.fakeIp },
        { label: "Hosts", value: value.hosts },
        { label: "Domain", value: value.domain },
        { label: "IP", value: value.ip },
        { label: "Selector", value: linked("/docs/group/selectors", "selector", value.selectorId, value.selectorName) },
        { label: "Rule", value: linked("/docs/bypass", "rule", value.ruleId, value.ruleName) },
        { label: "Lists", value: value.lists?.map(id => value.listNames?.[id] || id).join(", ") },
        { label: "Resolver", value: value.resolver },
    ]);
    const processRows = renderRows([
        { label: "Process", value: value.process },
        { label: "Pid", value: value.pid },
        { label: "Uid", value: value.uid },
        { label: "UdpMigrateId", value: value.udpMigrateId },
    ]);
    const tlsRows = renderRows([
        { label: "TlsServerName", value: value.tlsServerName },
        { label: "HttpHost", value: value.httpHost },
    ]);

    return (
        <div className="space-y-4">
            <ConnectionActions connection={value} />
            <DataSection title={label("Basic")}>
                {startContent}
                {basicRows}
                {endContent}
            </DataSection>
            {pathRows.length > 0 && <DataSection title={label("Path")}>{pathRows}</DataSection>}
            {(routeRows.length > 0 || (value.matchHistory?.length ?? 0) > 0) && (
                <DataSection title={label("Route")}>
                    {routeRows}
                    <MatchHistoryItem key={value.id} connectionId={value.id} matchedRuleId={value.ruleId} value={value.matchHistory ?? []} />
                </DataSection>
            )}
            {processRows.length > 0 && <DataSection title={label("Process")}>{processRows}</DataSection>}
            {tlsRows.length > 0 && (
                <DataSection title={label("TlsHttp")}>{tlsRows}</DataSection>
            )}
        </div>
    );
};

const MatchHistoryItem: FC<{ value: MatchHistoryEntry[]; connectionId: string; matchedRuleId?: string }> = ({ value, connectionId, matchedRuleId }) => {
    const { t } = useTranslation(["connections", "common"]);
    const winningIndex = matchedRuleId
        ? value.map(entry => entry.ruleId).lastIndexOf(matchedRuleId)
        : -1;
    const [opened, setOpened] = useState<Set<number>>(() => new Set(winningIndex >= 0 ? [winningIndex] : []));
    const [loaded, setLoaded] = useState<Record<number, MatchHistoryEntry>>({});
    const [loading, setLoading] = useState<Set<number>>(() => new Set(winningIndex >= 0 ? [winningIndex] : []));
    const attempted = useRef<Set<number>>(new Set());
    const requestVersion = useRef<Map<number, number>>(new Map());
    const controllers = useRef<Map<number, AbortController>>(new Map());
    // Auto-load only the winning rule on the first detail view. All other
    // rules are fetched on click; no synchronous state updates in this effect.
    useEffect(() => {
        if (winningIndex < 0 || !connectionId) return;
        // Capture stable maps once so cleanup does not read mutable ref.current.
        const versions = requestVersion.current;
        const activeControllers = controllers.current;
        const attemptedIndices = attempted.current;
        const controller = new AbortController();
        const version = (versions.get(winningIndex) ?? 0) + 1;
        versions.set(winningIndex, version);
        attemptedIndices.add(winningIndex);
        activeControllers.set(winningIndex, controller);
        void getConnectionMatchTrace(connectionId, winningIndex, controller.signal)
            .then(response => {
                if (versions.get(winningIndex) === version)
                    setLoaded(current => ({ ...current, [winningIndex]: response.entry }));
            })
            .catch(() => {
                // Older backend or connection closed. Fall back to flat history.
            })
            .finally(() => {
                if (versions.get(winningIndex) !== version) return;
                activeControllers.delete(winningIndex);
                setLoading(current => {
                    const next = new Set(current);
                    next.delete(winningIndex);
                    return next;
                });
            });
        return () => {
            controller.abort();
            if (activeControllers.get(winningIndex) === controller)
                activeControllers.delete(winningIndex);
            if (versions.get(winningIndex) === version)
                versions.set(winningIndex, version + 1);
            attemptedIndices.delete(winningIndex);
        };
    }, [connectionId, winningIndex]);

    useEffect(() => {
        const activeControllers = controllers.current;
        return () => {
            for (const controller of activeControllers.values()) controller.abort();
            activeControllers.clear();
        };
    }, []);
    const invalidate = (index: number) => {
        controllers.current.get(index)?.abort();
        controllers.current.delete(index);
        requestVersion.current.set(index, (requestVersion.current.get(index) ?? 0) + 1);
        attempted.current.delete(index);
    };
    const fetchWhenNeeded = (index: number) => {
        if (attempted.current.has(index) || !connectionId) return;
        attempted.current.add(index);
        const version = (requestVersion.current.get(index) ?? 0) + 1;
        requestVersion.current.set(index, version);
        setLoading(current => new Set(current).add(index));
        const controller = new AbortController();
        controllers.current.set(index, controller);
        void getConnectionMatchTrace(connectionId, index, controller.signal)
            .then(response => {
                if (requestVersion.current.get(index) !== version) return;
                setLoaded(current => ({ ...current, [index]: response.entry }));
            })
            .catch(() => {
                // The live trace is optional. Old/closed connections retain flat history.
            })
            .finally(() => {
                if (controllers.current.get(index) === controller) controllers.current.delete(index);
                if (requestVersion.current.get(index) !== version) return;
                setLoading(current => {
                    const next = new Set(current);
                    next.delete(index);
                    return next;
                });
            });
    };
    const release = (index: number) => {
        invalidate(index);
        setLoaded(current => {
            if (!(index in current)) return current;
            const next = { ...current };
            delete next[index];
            return next;
        });
        setLoading(current => {
            const next = new Set(current);
            next.delete(index);
            return next;
        });
    };
    const collapseAll = () => {
        for (const index of attempted.current) invalidate(index);
        setLoaded({});
        setLoading(new Set());
        setOpened(new Set());
    };
    const label = (key: string) => t(`detail.${key}`, { defaultValue: key });
    const toggle = (index: number) => {
        if (opened.has(index)) release(index);
        else fetchWhenNeeded(index);
        setOpened(current => {
            const next = new Set(current);
            if (next.has(index)) next.delete(index);
            else next.add(index);
            return next;
        });
    };
    const stateLabel = (state: string) => {
        if (state === "hit") return t("detail.Hit");
        if (state === "miss") return t("detail.Miss");
        if (state === "skipped") return t("circuit.skipped", { defaultValue: "Not evaluated" });
        return t("circuit.unknown", { defaultValue: "Unknown" });
    };

    if (!value || value.length === 0) return null;

    return (
        <DataListCustomItem>
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start">
                <div className="notranslate shrink-0 text-sm font-semibold capitalize text-sidebar-header sm:min-w-[120px]">
                    {label("MatchHistory")}
                </div>
                <div className="min-w-0 w-full grow overflow-hidden rounded-ui-lg border border-sidebar-border">
                    <div className="flex items-center justify-between gap-2 border-b border-sidebar-border bg-ui-surface-muted/50 px-3 py-2 text-xs text-ui-muted">
                        <span>{t("circuit.rulesChecked", { count: value.length })}</span>
                        <div className="flex gap-2">
                            <button type="button" className="hover:text-ui-heading" onClick={collapseAll}>
                                {t("circuit.collapseAll", { defaultValue: "Collapse all" })}
                            </button>
                        </div>
                    </div>
                    {value.map((entry, index) => {
                        const expanded = opened.has(index);
                        const trace = loaded[index]?.trace ?? entry.trace;
                        // The connection already records the winning rule ID.
                        // No detailed trace request is needed for this summary.
                        const state = trace?.state ?? (matchedRuleId && entry.ruleId
                            ? index === winningIndex ? "hit" : "miss"
                            : undefined);
                        const positive = state === "hit";
                        return (
                            <div key={`${entry.ruleId || entry.ruleName}-${index}`} className="min-w-0 border-b border-sidebar-border/60 last:border-0">
                                <div className={clsx(
                                    "flex min-w-0 items-center gap-2 px-2 py-1.5",
                                    expanded && "bg-ui-surface-muted/50",
                                )}>
                                    {/* This row is the rule's single visible root node.
                                        AND/OR/NOT descendants start directly below it. */}
                                    <button type="button"
                                        className="flex min-w-0 flex-1 items-center gap-2 rounded-ui-sm px-1 py-1.5 text-left hover:bg-ui-surface-muted"
                                        onClick={() => toggle(index)}
                                        aria-expanded={expanded}
                                        aria-label={entry.ruleName || label("Rule")}>
                                        {expanded ? <ChevronDown size={15} className="shrink-0 text-ui-muted"/> : <ChevronRight size={15} className="shrink-0 text-ui-muted"/>}
                                        <span className="notranslate min-w-0 break-words text-xs font-semibold text-sidebar-header [overflow-wrap:anywhere]">{entry.ruleName || label("Rule")}</span>
                                        {trace && <span className="shrink-0 rounded-ui-xs border border-ui-border bg-ui-surface px-1.5 py-0.5 text-xs font-semibold text-ui-muted">{trace.type.toUpperCase()}</span>}
                                    </button>
                                    <span className={clsx("shrink-0 text-xs font-medium", positive ? "text-ui-success" : "text-ui-muted")}>
                                        {state ? stateLabel(state) : `${entry.history?.length ?? 0} ${t("circuit.checks", { defaultValue: "checks" })}`}
                                    </span>
                                    {entry.ruleId && <a href={resourceLink("/docs/bypass", "rule", entry.ruleId)}
                                        className="shrink-0 text-xs text-ui-primary underline underline-offset-2">{label("Rule")}</a>}
                                </div>
                                {expanded && (trace
                                    ? <MatchTraceTree key={`${entry.ruleId || index}-tree`} trace={trace}/>
                                    : <div className="min-w-0 border-t border-sidebar-border/50 bg-ui-surface px-2 py-2">
                                        {loading.has(index) ? <p className="text-xs text-ui-muted">{t("common:state.loading")}</p> :
                                            <div className="space-y-1" aria-label={t("circuit.legacy", { defaultValue: "Flat history (no logical structure available)" })}>
                                                <p className="pb-1 text-xs text-ui-muted">
                                                    {t("circuit.legacy", { defaultValue: "Flat history (no logical structure available)" })}
                                                </p>
                                                {(entry.history ?? []).map((item, itemIndex) => (
                                                    <div key={`${item.id || item.listName}-${itemIndex}`} className="flex min-w-0 items-center justify-between gap-3 rounded-ui-sm px-2 py-1">
                                                        <span className="notranslate min-w-0 break-words text-xs text-sidebar-color [overflow-wrap:anywhere]">{item.listName || "-"}</span>
                                                        <span className={clsx("inline-flex shrink-0 items-center gap-1.5 text-xs", item.matched ? "text-ui-success" : "text-ui-muted")}>
                                                            {item.matched ? <Check size={13}/> : <X size={13}/>}
                                                            {item.matched ? label("Hit") : label("Miss")}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>}
                                    </div>)}
                            </div>
                        );
                    })}
                </div>
            </div>
        </DataListCustomItem>
    );
};
