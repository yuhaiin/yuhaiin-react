import { keys } from '@/api/keys';
import { getTraffic } from "@/api/connections";
import { formatBytes } from "@/common/format";
import dynamic from "@/component/AsyncComponent";
import { Card, CardBody, CardHeader } from "@/component/v2/card";
import { IconBox } from "@/component/v2/icon-box";
import Loading from "@/component/v2/loading";
import { ToggleGroup, ToggleItem } from "@/component/v2/togglegroup";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Activity, ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { FC, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import useSWR from "swr";
import { trafficRangeOf, trafficRanges, type LiveTrafficStore } from "./traffic";

const TrafficHistoryChartDynamic = dynamic(() => import("./TrafficHistoryChart"), { loading: <Loading /> });
const TrafficChartDynamic = dynamic(() => import("./TrafficChartv2"), { loading: <Loading /> });

const formatRate = (value?: number) => value == null ? "—" : `${formatBytes(value, 1, " ")}/s`;

/** The only part of the home page that renders on every live traffic sample. */
export const TrafficCard: FC<{
    live: LiveTrafficStore;
    selectedRange: string;
    onRangeChange: (range: string) => void;
}> = ({ live, selectedRange, onRangeChange }) => {
    const { t: uiT } = useTranslation("ui");
    const mobile = useMediaQuery('(max-width: 639px)');
    const chartHeight = mobile ? 220 : 300;
    const traffic = useSyncExternalStore(live.subscribe, live.get);
    const range = trafficRangeOf(selectedRange);
    const isLiveTraffic = range.key === "live";
    const { data: trafficHistory, error: trafficHistoryError } = useSWR(isLiveTraffic ? null : keys.connections.traffic(range.key), () => {
        const to = new Date();
        return getTraffic(range.interval!, new Date(to.getTime() - range.durationMs!), to);
    }, {
        refreshInterval: 30000,
        revalidateOnFocus: false,
    });

    return (
        <Card className="min-h-[240px] sm:min-h-[300px]" density="compact">
            <CardHeader className="flex-col items-stretch gap-3 !border-b-0 px-4 pb-1 pt-3.5 sm:flex-row sm:items-center">
                <div className="flex w-full min-w-0 items-start gap-3 sm:flex-1">
                    <IconBox
                        icon={Activity}
                        tone="neutral"
                        title={uiT(isLiveTraffic ? "liveTraffic" : "trafficHistory")}
                        description={uiT(isLiveTraffic ? "liveTrafficDescription" : "trafficHistoryDescription")}
                    />
                </div>

                <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
                    <ToggleGroup type="single" value={range.key} aria-label={uiT("trafficRange")} onValueChange={value => { if (value) onRangeChange(value); }}>
                        {trafficRanges.map(item => <ToggleItem key={item.key} value={item.key}>{item.key === 'live' && <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}{item.label}</ToggleItem>)}
                    </ToggleGroup>
                    <div className="flex items-center justify-end gap-4 text-xs text-ui-muted">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <ArrowDownToLine size={13} className="text-ui-info" />
                            <span className={isLiveTraffic ? "sr-only sm:not-sr-only" : undefined}>{uiT("download")}</span>
                            {isLiveTraffic && <span className="min-w-[4.5rem] text-right text-sm font-medium tabular-nums text-ui-heading">{formatRate(traffic.download[traffic.download.length - 1])}</span>}
                        </span>
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <ArrowUpFromLine size={13} className="text-ui-success" />
                            <span className={isLiveTraffic ? "sr-only sm:not-sr-only" : undefined}>{uiT("upload")}</span>
                            {isLiveTraffic && <span className="min-w-[4.5rem] text-right text-sm font-medium tabular-nums text-ui-heading">{formatRate(traffic.upload[traffic.upload.length - 1])}</span>}
                        </span>
                    </div>
                </div>
            </CardHeader>
            <CardBody className="!p-0">
                {isLiveTraffic
                    ? <TrafficChartDynamic data={traffic} minHeight={chartHeight} />
                    : <TrafficHistoryChartDynamic data={trafficHistory} error={trafficHistoryError?.msg} minHeight={chartHeight} />}
            </CardBody>
        </Card>
    );
};
