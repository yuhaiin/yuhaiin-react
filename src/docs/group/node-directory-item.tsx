import { useTranslation } from 'react-i18next';
import { type OutboundRuntimeStatus } from "@/api/node-observability";
import { outboundStateVariant, formatNodeBytes } from "./NodeRuntimeOverview";
import { type NodeLatencyType } from "@/api/nodes";
import { Badge } from "@/component/v2/badge";
import { WorkspaceSelectionMarker } from "@/component/workspace-layout";
import { Spinner } from "@/component/v2/spinner";
import { type Node } from "@/contract/node";
import clsx from "clsx";
import { Check } from "lucide-react";
import { memo } from "react";
import { type NodeLatencyState, latencyText, isLatencyError, latencyTextClass } from "./latency";
import { chainLabel } from "./node-overview";

export const NodeDirectoryItem = memo(function NodeDirectoryItem({ item, selected, onOpen, latency, busy, defaults, runtime }: {
    item: Node; selected: boolean; onOpen: () => void; latency?: NodeLatencyState;
    busy?: Partial<Record<NodeLatencyType, boolean>>; defaults: { tcp?: Node; udp?: Node } | undefined;
    runtime?: OutboundRuntimeStatus;
}) {
    const { t: uiT } = useTranslation('ui');
    const { t } = useTranslation('routing');
    return <button type="button" aria-label={item.name || item.id} aria-current={selected ? 'true' : undefined} title={item.name || item.id} onClick={onOpen}
        className={clsx('relative flex w-full min-w-0 items-center gap-2.5 rounded-ui-md px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-focus', !selected && 'hover:bg-ui-surface-muted/75')}>
        {selected && <WorkspaceSelectionMarker />}
        <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2"><span className="min-w-0 flex-1 truncate text-sm font-medium leading-5 text-ui-heading">{item.name || item.id}</span>
                <span className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', item.enabled ? 'bg-ui-success' : 'bg-ui-muted/50')} role="img" aria-label={item.enabled ? uiT('enabled') : uiT('off')} />
                {(defaults?.tcp?.id === item.id || defaults?.udp?.id === item.id) && <Check size={13} aria-label={t('defaultNode')} className="shrink-0 text-ui-primary" />}
                {runtime && <Badge pill variant={outboundStateVariant(runtime.state)}>{t(`outboundState_${runtime.state}`)}</Badge>}
            </div>
            <div className="mt-0.5 flex min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-xs leading-4 text-ui-muted">{chainLabel(item) || t('noProtocol')}{!item.enabled && ` · ${uiT('off')}`}</span>
                {runtime && <span className="shrink-0 font-mono text-xs tabular-nums text-ui-muted" title={t('outboundTrafficHelp')}>
                    ↓ {formatNodeBytes(runtime.downloadBps)}/s
                </span>}
                {busy?.tcp ? <Spinner size="sm" /> : latency?.tcp && (isLatencyError(latency.tcp)
                    ? <span className="shrink-0 text-xs text-ui-danger" title={latency.tcp.error}>{uiT('failedLabel')}</span>
                    : <span className={clsx('shrink-0 font-mono text-xs tabular-nums', latencyTextClass(latency.tcp))}>{latencyText(latency.tcp)}</span>)}
            </div>
        </div>
    </button>;
});
