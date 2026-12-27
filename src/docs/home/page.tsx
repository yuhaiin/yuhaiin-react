import { keys } from '@/api/keys';
import { PageHeader } from '@/component/v2/page-header';

import { getTelemetry } from "@/api/connections";
import { activeNodes, selectedNodes } from "@/api/nodes";
import { Card, CardBody, CardHeader, MainContainer } from "@/component/v2/card";
import { IconBox } from "@/component/v2/icon-box";
import type { Node } from "@/contract/node";
import clsx from "clsx";
import { Activity, Network } from "lucide-react";
import { FC, useState } from "react";
import { useTranslation } from "react-i18next";
import useSWR from "swr";
import { FlowContainer } from "../connections/flow-card";
import Activates from "../group/activates/page";
import { NodeModal } from "../node/modal";
import TelemetryOverview from "./TelemetryOverview";
import HomeCountries from "./HomeCountries";
import SetupCard from "./SetupCard";
import { AndroidVpnCard } from "../android/AndroidVpnCard";
import { useAndroidPlatform } from "@/hooks/use-android-platform";
import { TrafficCard } from "./TrafficCard";
import { createLiveTraffic, trafficRangeOf, trafficRanges } from "./traffic";

const EndpointCard: FC<{
    label: string;
    node?: Node;
    error?: string;
    onOpen: (node: Node) => void;
}> = ({ label, node, error, onOpen }) => {
    const { t } = useTranslation(["common"]);
    const unavailable = t("state.notAvailable");

    return (
        <button
            type="button"
            disabled={!node || Boolean(error)}
            onClick={() => node && onOpen(node)}
            className={clsx(
                "group flex min-h-[76px] sm:min-h-[82px] w-full min-w-0 flex-col justify-center rounded-ui-xl border border-ui-border bg-ui-surface p-3 sm:p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus",
                node && !error
                    ? "cursor-pointer hover:border-ui-primary/35 hover:bg-ui-surface-muted/40"
                    : "cursor-default opacity-90"
            )}
        >
            <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-normal text-ui-muted">{label}</span>
                <Network size={14} className="shrink-0 text-ui-muted/70 transition-colors group-hover:text-ui-primary" />
            </div>
            {error ? (
                <div className="truncate text-sm font-medium text-ui-danger" title={error}>{error}</div>
            ) : node ? (
                <div className="min-w-0 space-y-1">
                    <div className="truncate text-base font-medium text-ui-heading" title={node.name || node.id}>
                        {node.name || node.id}
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                        {node.group && (
                            <span className="shrink-0 rounded-full bg-ui-chip px-2 py-0.5 text-xs font-medium text-ui-chip-fg">
                                {node.group}
                            </span>
                        )}
                        <span className="truncate text-xs text-ui-muted">{node.chain.map(step => step.type).join(" → ")}</span>
                    </div>
                </div>
            ) : (
                <div className="text-sm font-medium text-ui-muted">{unavailable}</div>
            )}
        </button>
    );
};

function HomePage() {
    const android = useAndroidPlatform();
    const { t: uiT } = useTranslation('ui');

    const { t } = useTranslation(["home", "common"]);
    const { data: active, error: activeError } = useSWR(keys.nodes.active, activeNodes, { revalidateOnFocus: false, refreshInterval: 15000 });
    const [nodeModal, setNodeModal] = useState<{ show: boolean; node?: Node }>({ show: false });
    const { data: now, error: nowError } = useSWR(keys.nodes.selected, selectedNodes, {
        refreshInterval: 5000,
        revalidateOnFocus: false,
    });
    // Read by TrafficCard alone, so a live sample does not re-render the page.
    const [live] = useState(createLiveTraffic);
    const [selectedRange, setSelectedRange] = useState("live");
    const range = trafficRangeOf(selectedRange);
    const isLiveTraffic = range.key === "live";
    const telemetryRange = isLiveTraffic ? trafficRanges[1] : range;
    const { data: telemetry, error: telemetryError } = useSWR(keys.connections.telemetry(telemetryRange.durationMs!, 20), () => {
        const to = new Date();
        // 20 per dimension: the breakdown shows 5 until expanded, and the
        // country map needs more than a handful of countries.
        return getTelemetry(new Date(to.getTime() - telemetryRange.durationMs!), to, 20);
    }, {
        refreshInterval: 30000,
        revalidateOnFocus: false,
    });

    return (
        <div className="box-border min-h-full">
            <NodeModal
                show={nodeModal.show}
                node={nodeModal.node}
                readOnly
                onHide={() => setNodeModal({ show: false })}
            />

            <PageHeader title={t('nav:home')} className="mb-3 lg:mb-4" actions={activeError ? <span className="text-sm text-ui-danger">{activeError.msg}</span> : <span className="flex items-center gap-2 text-xs text-ui-muted"><Activity size={15} aria-hidden="true" className="text-ui-success" />{active?.items.length ?? '—'} {uiT('activeNodes')}</span>} />
            {/* One vertical rhythm: the stack's gap spaces every block, so no block carries its own margin. */}
            <MainContainer className="flex flex-col gap-3 sm:gap-4">
            {/* On Android the VPN state and its switch come first. */}
            {android && <AndroidVpnCard compact />}
            <div className="grid grid-cols-2 shrink-0 gap-2 sm:gap-3">
                <EndpointCard
                    label={t("tcpEndpoint")}
                    node={now?.tcp}
                    error={nowError?.msg}
                    onOpen={(node) => setNodeModal({ show: true, node })}
                />
                <EndpointCard
                    label={t("udpEndpoint")}
                    node={now?.udp}
                    error={nowError?.msg}
                    onOpen={(node) => setNodeModal({ show: true, node })}
                />
            </div>

            <FlowContainer onFlow={isLiveTraffic ? live.append : undefined} variant="summary" />

                <SetupCard />
                <TrafficCard live={live} selectedRange={selectedRange} onRangeChange={setSelectedRange} />

                <div className="py-1"><Activates showFooter={false} /></div>
                <HomeCountries telemetry={telemetry} range={isLiveTraffic ? "24H" : range.label} />
                <Card density="compact">
                    <CardHeader className="px-4 py-3.5">
                        <IconBox
                            icon={Activity}
                            tone="neutral"
                            title={uiT("trafficBreakdown")}
                            description={uiT("trafficBreakdownDescription", { range: isLiveTraffic ? "24H" : range.label })}
                        />
                    </CardHeader>
                    <CardBody>
                        <TelemetryOverview data={telemetry} error={telemetryError?.msg} />
                    </CardBody>
                </Card>
            </MainContainer>

        </div>
    );
}

export default HomePage;
