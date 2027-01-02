import { errorMessage } from "@/common/error";
import { numberValue } from "@/common/number";
import { getTotalFlow } from "@/api/connections";
import type { Counter, TotalFlow } from "@/contract/connection";
import { useEffect, useRef, useState } from "react";
import {formatBytes} from "@/common/format";

export class Flow {
    download: number;
    downloadRate: number;
    upload: number;
    uploadRate: number;
    counters: Record<string, Counter>;
    time: Date;

    constructor(download = 0, downloadRate = 0, upload = 0, uploadRate = 0, counters: Record<string, Counter> = {}) {
        this.download = download;
        this.downloadRate = downloadRate;
        this.upload = upload;
        this.uploadRate = uploadRate;
        this.counters = counters;
        this.time = new Date();
    }

    DownloadString() {
        return `${formatBytes(this.downloadRate, 2, " ")}/s`;
    }

    UploadString() {
        return `${formatBytes(this.uploadRate, 2, " ")}/s`;
    }

    DownloadTotalString() {
        return formatBytes(this.download);
    }

    UploadTotalString() {
        return formatBytes(this.upload);
    }
}

type UseFlowOptions = {
    enabled?: boolean;
    refreshInterval?: number;
};

type FlowPollingState = {
    data?: Flow;
    error?: string;
    isLoading: boolean;
    isValidating: boolean;
};

function createFlow(raw: TotalFlow, prev?: Flow) {
    const download = numberValue(raw.download);
    const upload = numberValue(raw.upload);
    const incoming = raw.counters ?? {};
    const counters = Object.fromEntries(Object.entries(incoming).map(([key, counter]) => {
        const previous = prev?.counters[key];
        return [key, previous && numberValue(previous.download) === numberValue(counter.download)
            && numberValue(previous.upload) === numberValue(counter.upload) ? previous : counter];
    }));
    if (!prev) return new Flow(download, 0, upload, 0, counters);

    const duration = Math.max((Date.now() - prev.time.getTime()) / 1000, 1);
    const downloadRate = Math.max(0, (download - prev.download) / duration);
    const uploadRate = Math.max(0, (upload - prev.upload) / duration);
    return new Flow(download, downloadRate, upload, uploadRate, counters);
}

function countersUnchanged(a?: Record<string, Counter>, b?: Record<string, Counter>) {
    if (a === b) return true;
    if (!a || !b) return false;
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) return false;
    for (const key of aKeys) {
        const prev = a[key];
        const next = b[key];
        if (!next) return false;
        if (numberValue(prev?.download) !== numberValue(next.download)) return false;
        if (numberValue(prev?.upload) !== numberValue(next.upload)) return false;
    }
    return true;
}

function flowUnchanged(prev: Flow | undefined, next: Flow) {
    if (!prev) return false;
    if (prev.download !== next.download || prev.upload !== next.upload) return false;
    if (Math.abs(prev.downloadRate - next.downloadRate) > 0.5) return false;
    if (Math.abs(prev.uploadRate - next.uploadRate) > 0.5) return false;
    return countersUnchanged(prev.counters, next.counters);
}

export function useFlow(options?: UseFlowOptions) {
    const enabled = options?.enabled ?? true;
    const refreshInterval = options?.refreshInterval ?? 2000;
    const lastFlowRef = useRef<Flow | undefined>(undefined);
    const [state, setState] = useState<FlowPollingState>({
        isLoading: enabled,
        isValidating: false,
    });

    useEffect(() => {
        if (!enabled) return;

        let stopped = false;
        let inFlight: AbortController | undefined;
        let timer: number | undefined;
        let visible = typeof document === "undefined" || document.visibilityState !== "hidden";

        const clearTimer = () => {
            if (timer !== undefined) {
                window.clearTimeout(timer);
                timer = undefined;
            }
        };

        const schedule = () => {
            clearTimer();
            if (stopped || !visible) return;
            timer = window.setTimeout(() => {
                void poll();
            }, refreshInterval);
        };

        const poll = async () => {
            if (stopped || !visible || inFlight) return;
            const controller = new AbortController();
            inFlight = controller;
            const firstLoad = !lastFlowRef.current;
            if (firstLoad) {
                setState(prev => ({ ...prev, isLoading: true, isValidating: true }));
            }
            try {
                const raw = await getTotalFlow(controller.signal);
                if (stopped || !visible || controller.signal.aborted) return;
                const flow = createFlow(raw, lastFlowRef.current);
                if (flowUnchanged(lastFlowRef.current, flow)) {
                    lastFlowRef.current = flow;
                    setState(prev => prev.error || prev.isLoading || prev.isValidating
                        ? { ...prev, error: undefined, isLoading: false, isValidating: false }
                        : prev);
                } else {
                    lastFlowRef.current = flow;
                    setState({ data: flow, isLoading: false, isValidating: false, error: undefined });
                }
            } catch (error) {
                if (stopped || !visible || controller.signal.aborted) return;
                setState(prev => ({
                    ...prev,
                    error: error ? errorMessage(error) : "failed to fetch flow",
                    isLoading: false,
                    isValidating: false,
                }));
            } finally {
                if (inFlight === controller) inFlight = undefined;
                schedule();
            }
        };

        const onVisibility = () => {
            visible = document.visibilityState !== "hidden";
            if (visible) {
                void poll();
                return;
            }
            clearTimer();
            inFlight?.abort();
            inFlight = undefined;
            setState(prev => ({ ...prev, isValidating: false }));
        };

        document.addEventListener("visibilitychange", onVisibility);
        void poll();

        return () => {
            stopped = true;
            inFlight?.abort();
            clearTimer();
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [enabled, refreshInterval]);

    return {
        ...state,
        isLoading: enabled && state.isLoading,
        isValidating: enabled && state.isValidating,
    };
}
