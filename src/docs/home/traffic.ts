import type { TrafficSeries } from "@/contract/connection";
import type { Flow } from "../connections/flow";

export type LiveTraffic = { labels: string[]; upload: number[]; download: number[]; rawMax: number };

export function appendTrafficSample(prevState: LiveTraffic, nextFlow: Flow, limit = 120): LiveTraffic {
    const time = nextFlow.time.toLocaleTimeString();
    const pointMax = Math.max(nextFlow.uploadRate, nextFlow.downloadRate);
    const labels = [...prevState.labels, time];
    const upload = [...prevState.upload, nextFlow.uploadRate];
    const download = [...prevState.download, nextFlow.downloadRate];
    let rawMax = Math.max(prevState.rawMax, pointMax);

    if (labels.length > limit) {
        labels.shift();
        const expiredUpload = upload.shift();
        const expiredDownload = download.shift();
        if (expiredUpload === rawMax || expiredDownload === rawMax) rawMax = Math.max(...upload, ...download, 0);
    }

    return { labels, upload, download, rawMax };
}

export const trafficRanges: Array<{ key: string; label: string; interval?: TrafficSeries["interval"]; durationMs?: number }> = [
    { key: "live", label: "Live" },
    { key: "24h", label: "24H", interval: "hour", durationMs: 24 * 60 * 60 * 1000 },
    { key: "7d", label: "7D", interval: "day", durationMs: 7 * 24 * 60 * 60 * 1000 },
    { key: "30d", label: "30D", interval: "day", durationMs: 30 * 24 * 60 * 60 * 1000 },
    { key: "12m", label: "12M", interval: "month", durationMs: 365 * 24 * 60 * 60 * 1000 },
];

export const trafficRangeOf = (key: string) => trafficRanges.find(item => item.key === key) ?? trafficRanges[0];

export type LiveTrafficStore = ReturnType<typeof createLiveTraffic>;

/** Holds the live samples outside React state, so only their subscriber renders when one arrives. */
export function createLiveTraffic() {
    let traffic: LiveTraffic = { labels: [], upload: [], download: [], rawMax: 0 };
    const listeners = new Set<() => void>();
    return {
        get: () => traffic,
        append: (flow: Flow) => {
            traffic = appendTrafficSample(traffic, flow);
            listeners.forEach(listener => listener());
        },
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
    };
}
