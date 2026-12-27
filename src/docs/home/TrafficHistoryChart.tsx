import { chartPalette } from './chart-palette';
import { useTheme } from "@/common/ThemeProvider";
import { useTranslation } from 'react-i18next';
import type { TrafficSeries } from "@/contract/connection";
import { Chart as ChartJS, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip, type TooltipItem } from "chart.js";
import { FC, useMemo } from "react";
import { Line } from "react-chartjs-2";
import { formatBytes } from "@/common/format";
import { formatTrafficTicks } from "./format";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const dateFormat: Record<TrafficSeries["interval"], Intl.DateTimeFormatOptions> = {
    hour: { hour: "2-digit", minute: "2-digit" },
    day: { month: "short", day: "numeric" },
    month: { year: "numeric", month: "short" },
};

function bucketSeconds(start: string, interval: TrafficSeries["interval"]): number {
    if (interval === "hour") return 60 * 60;
    if (interval === "day") return 24 * 60 * 60;
    const date = new Date(start);
    return (Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) - date.getTime()) / 1000;
}

const TrafficHistoryChart: FC<{ data?: TrafficSeries; error?: string; minHeight: number }> = ({ data, error, minHeight }) => {
    const { t: uiT, i18n } = useTranslation('ui');
    const { resolved } = useTheme();
    // CSS variables change with the resolved mode, even though the reader has no arguments.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    const palette = useMemo(() => chartPalette(), [resolved]);
    const textColor = palette.axis;

    const chartData = useMemo(() => {
        const formatter = new Intl.DateTimeFormat(i18n.language, dateFormat[data?.interval ?? "hour"]);
        return {
            labels: (data?.items ?? []).map(item => formatter.format(new Date(item.start))),
            datasets: [
                {
                    label: uiT("download"),
                    data: (data?.items ?? []).map(item => Number(item.download)),
                    borderColor: palette.downloadStroke,
                    backgroundColor: palette.downloadFill,
                    borderWidth: 2,
                    pointRadius: 2,
                    pointHoverRadius: 4,
                    fill: true,
                    tension: 0.28,
                },
                {
                    label: uiT("upload"),
                    data: (data?.items ?? []).map(item => Number(item.upload)),
                    borderColor: palette.uploadStroke,
                    backgroundColor: palette.uploadFill,
                    borderWidth: 2,
                    pointRadius: 2,
                    pointHoverRadius: 4,
                    fill: true,
                    tension: 0.28,
                },
            ],
        };
    }, [data, uiT, i18n.language, palette]);

    if (error) return <div className="flex items-center justify-center p-6 text-center text-sm text-ui-danger" style={{ minHeight }}>{error}</div>;
    if (!data) return <div className="flex items-center justify-center p-6 text-center text-sm text-ui-muted" style={{ minHeight }}>{uiT("loadingTrafficHistory")}</div>;
    if (data.items.length === 0) return <div className="flex items-center justify-center p-6 text-center text-sm text-ui-muted" style={{ minHeight }}>{uiT("noTrafficRecordedInThisRange")}</div>;

    return (
        <div className="p-4" style={{ minHeight }}>
            <Line
                data={chartData}
                options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: "index", intersect: false },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: palette.tooltipBg,
                            borderColor: palette.tooltipBorder,
                            borderWidth: 1,
                            titleColor: textColor,
                            bodyColor: palette.tooltipText,
                            footerColor: textColor,
                            usePointStyle: true,
                            boxWidth: 8,
                            boxHeight: 8,
                            boxPadding: 4,
                            padding: 10,
                            cornerRadius: 8,
                            titleFont: { size: 12, weight: 400 },
                            bodyFont: { size: 12, weight: 500 },
                            footerFont: { size: 11, weight: 400 },
                            titleMarginBottom: 6,
                            footerMarginTop: 6,
                            callbacks: {
                                labelColor: (context: TooltipItem<"line">) => {
                                    const color = context.dataset.borderColor as string;
                                    return { borderColor: color, backgroundColor: color };
                                },
                                label: (context: TooltipItem<"line">) => {
                                    const total = Number(context.parsed.y);
                                    return `${context.dataset.label}: ${formatBytes(total, 1, " ")}`;
                                },
                                footer: (contexts: TooltipItem<"line">[]) => {
                                    const item = data.items[contexts[0]?.dataIndex ?? 0];
                                    const rates = contexts.map(context => `${context.dataset.label} ${formatBytes(Number(context.parsed.y) / bucketSeconds(item.start, data.interval), 1, " ")}/s`);
                                    return `${uiT("average")}: ${rates.join(" · ")}`;
                                },
                            },
                        },
                    },
                    scales: {
                        y: { beginAtZero: true, ticks: { color: textColor, callback: (_value, index, ticks) => formatTrafficTicks(ticks.map(tick => Number(tick.value)))[index] }, grid: { color: palette.grid } },
                        x: { grid: { display: false }, ticks: { color: textColor, maxRotation: 0, autoSkipPadding: 18 } },
                    },
                }}
            />
        </div>
    );
};

export default TrafficHistoryChart;
