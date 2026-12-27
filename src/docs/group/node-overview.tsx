import { DetailBack } from '@/component/v2/detail-back';
import { useTranslation } from 'react-i18next';
import { type OutboundRuntimeStatus } from "@/api/node-observability";
import { NodeRuntimeOverview } from "./NodeRuntimeOverview";
import { type NodeLatencyType } from "@/api/nodes";
import { Badge } from "@/component/v2/badge";
import { Button } from "@/component/v2/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/component/v2/dropdown";
import { Spinner } from "@/component/v2/spinner";
import { type Node } from "@/contract/node";
import clsx from "clsx";
import { ChevronDown, Gauge, Power } from "lucide-react";
import { FC, type ReactNode } from "react";
import { type NodeLatencyValue, type NodeLatencyState, latencyActions, latencyText, latencyDetail, isLatencyError, latencyTextClass, isEmptyLatency } from "./latency";

export function chainLabel(node: Node): string {
    return node.chain.map((item) => item.type).join(" -> ");
}

const ResultChip: FC<{ label: string; value: NodeLatencyValue | undefined; loading?: boolean }> = ({ label, value, loading }) => {
    const { t: uiT } = useTranslation('ui');
    if (!loading && isEmptyLatency(value)) return null;
    const failed = !loading && isLatencyError(value);
    return (
        <div title={failed ? value.error : undefined} className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-ui-border/80 bg-ui-bg px-3 py-1.5">
            <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-ui-muted">{label}</span>
            {loading
                ? <Spinner size="sm" />
                : <span className={clsx("truncate text-sm font-medium", !failed && "font-mono", latencyTextClass(value))}>{failed ? uiT('failedLabel') : latencyText(value)}</span>}
        </div>
    );
};

const ResultRow: FC<{ label: string; value: NodeLatencyValue | undefined; loading?: boolean }> = ({ label, value, loading }) => {
    if (!loading && isEmptyLatency(value)) return null;
    return (
        <div className="flex min-w-0 items-start gap-3 rounded-ui-md border border-ui-border/70 bg-ui-bg/80 px-3 py-2">
            <span className="mt-0.5 w-16 shrink-0 text-xs font-medium uppercase tracking-wide text-ui-muted">{label}</span>
            {loading
                ? <Spinner size="sm" className="mt-0.5" />
                : (
                    <span className={clsx("min-w-0 break-all text-sm font-medium font-mono leading-snug", latencyTextClass(value))}>
                        {latencyText(value)}
                    </span>
                )}
        </div>
    );
};

const ResultGroup: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
    <div className="min-w-0 space-y-2">
        <div className="text-xs font-medium text-ui-muted">{title}</div>
        <div className="space-y-2">{children}</div>
    </div>
);

export function NodeOverview({ item, latency, busy, defaults, onLatency, onUse, onBack, using, locked, runtime, runtimeError }: {
    item: Node; latency?: NodeLatencyState; busy?: Partial<Record<NodeLatencyType, boolean>>;
    defaults?: { tcp?: Node; udp?: Node }; onLatency: (type: NodeLatencyType) => void;
    onUse: () => void; onBack: () => void; using: boolean; locked: boolean;
    runtime?: OutboundRuntimeStatus; runtimeError?: string;
}) {
    const { t: uiT } = useTranslation('ui');
    const { t } = useTranslation('routing');
    const hasLatency = Boolean(busy?.tcp || busy?.udp || !isEmptyLatency(latency?.tcp) || !isEmptyLatency(latency?.udp));
    const hasIp = Boolean(busy?.ip || latency?.ip);
    const hasStun = Boolean(busy?.stun || busy?.stun_tcp || latency?.stun || latency?.stun_tcp);
    return <>
        <header className="mb-5 border-b border-ui-border/60 pb-5">
            <DetailBack label={t('backToNodes')} onBack={onBack} />
            <p className="mb-1 text-xs text-ui-muted">{t('nodeDetails')}</p>
            <h2 className="break-words text-xl font-medium tracking-tight text-ui-heading">{item.name || item.id}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <Badge pill variant={item.enabled ? 'success' : 'secondary'}>{item.enabled ? uiT('enabled') : uiT('off')}</Badge>
                <span className="text-ui-muted">{item.group || 'manual'}</span>
                {defaults?.tcp?.id === item.id && <span className="text-ui-muted">{t('defaultForTCP')}</span>}
                {defaults?.udp?.id === item.id && <span className="text-ui-muted">{t('defaultForUDP')}</span>}
            </div>
        </header>
        <NodeRuntimeOverview status={runtime} error={runtimeError} />
        <section className="mb-6 border-b border-ui-border/60 pb-6" aria-label={t('connectivityChecks')}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-medium text-ui-heading">{t('connectivityChecks')}</h3>
                <div className="flex flex-wrap gap-2">
                    <Dropdown><DropdownTrigger asChild><Button permission="nodes:write" size="sm" variant="outline-secondary" className="gap-2" disabled={locked}><Gauge size={15} />{uiT('test')}<ChevronDown size={14} /></Button></DropdownTrigger>
                        <DropdownContent align="end">{latencyActions.map(action => <DropdownItem key={action.type} disabled={locked || busy?.[action.type]} onSelect={() => onLatency(action.type)}>{busy?.[action.type] ? <Spinner size="sm" className="mr-2" /> : <Gauge size={15} className="mr-2" />}{action.label}</DropdownItem>)}</DropdownContent>
                    </Dropdown>
                    <Button permission="nodes:write" size="sm" variant="outline-secondary" className="gap-2" disabled={locked || using || !item.enabled} onClick={onUse}>{using ? <Spinner size="sm" /> : <Power size={15} />}{t('setDefaultNode')}</Button>
                </div>
            </div>
            {hasLatency || hasIp || hasStun ? <div className="grid gap-4 sm:grid-cols-2">
                {hasLatency && <ResultGroup title={t('lastLatencyResults')}><div className="flex flex-wrap gap-2"><ResultChip label="TCP" value={latency?.tcp} loading={busy?.tcp} /><ResultChip label="UDP" value={latency?.udp} loading={busy?.udp} /></div>
                    {(['tcp', 'udp'] as const).map(kind => {
                        const value = latency?.[kind];
                        return !busy?.[kind] && isLatencyError(value) && <p key={kind} className="break-all font-mono text-xs leading-snug text-ui-danger"><span className="mr-2 uppercase text-ui-muted">{kind}</span>{value.error}</p>;
                    })}
                </ResultGroup>}
                {hasIp && <ResultGroup title={uiT('ip')}><ResultRow label="IPv4" value={latencyDetail(latency?.ip, 'ipv4')} loading={busy?.ip} /><ResultRow label="IPv6" value={latencyDetail(latency?.ip, 'ipv6')} loading={busy?.ip} /></ResultGroup>}
                {hasStun && <ResultGroup title="STUN"><div className="flex flex-wrap gap-2"><ResultChip label="NAT" value={latencyDetail(latency?.stun, 'mapping')} loading={busy?.stun} /><ResultChip label="Filter" value={latencyDetail(latency?.stun, 'filtering')} loading={busy?.stun} /></div><ResultRow label="Mapped" value={latencyDetail(latency?.stun, 'mappedAddress')} loading={busy?.stun} /><ResultRow label="TCP" value={latencyDetail(latency?.stun_tcp, 'mappedAddress')} loading={busy?.stun_tcp} /></ResultGroup>}
            </div> : <p className="text-sm text-ui-muted">{uiT('noTestResultsYet')}</p>}
        </section>
    </>;
}
