import flowStyles from './flow-summary.module.css';
import type { Counter } from "@/contract/connection";
import { clsx } from "clsx";
import { ArrowDown, ArrowUp } from "lucide-react";
import React, { FC, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Flow, useFlow } from "./flow";

type MetricProps = {
    label: string;
    value: React.ReactNode;
    error?: string;
};

const MetricCard: FC<MetricProps & { accent?: "download" | "upload" | "neutral"; summary?: boolean; emphasized?: boolean; compact?: boolean }> = ({ label, value, error, accent = "neutral", summary = false, emphasized = false, compact = false }) => {
    const display = error || value;
    const prevRef = useRef(display);
    const [pulse, setPulse] = useState(false);

    useEffect(() => {
        if (summary) return;
        if (prevRef.current === display) return;
        prevRef.current = display;
        setPulse(true);
        const timer = window.setTimeout(() => setPulse(false), 280);
        return () => window.clearTimeout(timer);
    }, [display, summary]);

    return (
        <div
            className={clsx(
                "relative flex min-h-[76px] flex-col justify-center overflow-hidden transition-colors",
                compact && flowStyles.metric,
                summary
                    ? "border-ui-border/80 bg-transparent px-3 py-3 sm:px-4 first:border-l-0 sm:border-l sm:first:border-l-0"
                    : "rounded-ui-xl border bg-[var(--metric-bg)] p-4 shadow-ui-card border-[var(--metric-border)] hover:border-ui-primary/25",
            )}
        >
            <div className={clsx(
                "mb-1.5 flex items-center gap-1.5 text-xs font-normal leading-normal text-[var(--metric-label)]",
                !summary && "tracking-normal",
                compact && flowStyles.label,
            )}>
                {summary && (
                    <span className={clsx(
                        "inline-flex items-center justify-center",
                        accent === "upload" ? "text-ui-success" : "text-ui-info",
                    )}>
                        {accent === "upload" ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                    </span>
                )}
                <span>{label}</span>
            </div>
            <div className={clsx(
                "truncate font-mono font-medium leading-tight tabular-nums text-[var(--metric-value)]",
                summary && emphasized ? "text-[length:clamp(1rem,5vw,1.5rem)]" : "text-xl",
                compact && flowStyles.value,
                pulse && "animate-dataUpdate",
                error && "text-ui-danger"
            )}>
                {display}
            </div>
        </div>
    );
};

export const FlowCard: FC<{
    lastFlow?: Flow;
    flow_error?: string;
    extra_fields?: MetricProps[];
    variant?: "default" | "summary";
    compact?: boolean;
}> = ({ lastFlow, flow_error, extra_fields, variant = "default", compact = false }) => {
    const { t } = useTranslation(["connections", "common"]);
    const loading = t("common:state.loading");
    const hasExtra = Boolean(extra_fields?.length);
    const summary = variant === "summary";

    return (
        <div
            className={clsx(
                "mb-3 w-full",
                summary && compact && flowStyles.compact,
                summary && "grid overflow-hidden rounded-ui-lg border border-ui-border bg-ui-surface shadow-ui-card",
                summary
                    ? hasExtra ? "grid-cols-2 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-2 sm:grid-cols-2 xl:grid-cols-4"
                    : clsx("grid gap-3", hasExtra ? "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"),
            )}
        >
            <MetricCard compact={summary && compact} summary={summary} emphasized accent="download" label={t("downloadRate")} value={lastFlow ? lastFlow.DownloadString() : loading} error={flow_error} />
            <MetricCard compact={summary && compact} summary={summary} emphasized accent="upload" label={t("uploadRate")} value={lastFlow ? lastFlow.UploadString() : loading} error={flow_error} />
            <MetricCard compact={summary && compact} summary={summary} accent="download" label={t("totalDownload")} value={lastFlow ? lastFlow.DownloadTotalString() : loading} error={flow_error} />
            <MetricCard compact={summary && compact} summary={summary} accent="upload" label={t("totalUpload")} value={lastFlow ? lastFlow.UploadTotalString() : loading} error={flow_error} />
            {extra_fields?.map((field, index) => (
                <MetricCard key={`extra-field-${index}`} compact={summary && compact} summary={summary} label={field.label} value={field.value || loading} error={field.error} />
            ))}
        </div>
    );
};

export const FlowContainer: FC<{
    onUpdate?: (counters: Record<string, Counter>) => void;
    onFlow?: (flow: Flow) => void;
    extra_fields?: MetricProps[];
    enabled?: boolean;
    refreshInterval?: number;
    variant?: "default" | "summary";
    compact?: boolean;
}> = React.memo(({ onUpdate, onFlow, extra_fields, enabled, refreshInterval, variant, compact }) => {
    const { data: lastFlow, error: flow_error } = useFlow({ enabled, refreshInterval });

    useEffect(() => {
        if (onUpdate && lastFlow) onUpdate(lastFlow.counters);
        if (onFlow && lastFlow) onFlow(lastFlow);
    }, [onUpdate, onFlow, lastFlow]);

    return <FlowCard lastFlow={lastFlow} flow_error={lastFlow ? undefined : flow_error} extra_fields={extra_fields} variant={variant} compact={compact} />;
});
