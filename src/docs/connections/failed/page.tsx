import { keys } from '@/api/keys';
import { PageHeader } from '@/component/v2/page-header';
import { ConnectionActions } from '../connection-actions';
import { useTranslation } from 'react-i18next';
import { usePagination } from "@/hooks/use-pagination";

import { getFailedHistory } from "@/api/connections"
import { Button } from "@/component/v2/button"
import { MainContainer } from "@/component/v2/card";
import { DataListItem, DataSection } from "@/component/v2/datalist"
import { HistoryList, HistoryListSkeleton, HistoryTitle, HistoryToolbar, formatHistoryTime, formatProtocolLabel, matchesHistorySearch, nextHistorySort, type HistoryColumn } from "@/component/v2/history-list"
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader, ModalTitle } from "@/component/v2/modal"
import type { FailedHistory as FailedHistoryItem } from "@/contract/connection"
import { Bug } from "lucide-react"
import { useMemo, useState } from "react"
import useSWR from "swr"
import Loading from "../../../component/v2/loading"

export function sortFailedHistory(
    items: FailedHistoryItem[],
    sortBy: string,
    sortOrder: "asc" | "desc",
) {
    const dir = sortOrder === "asc" ? 1 : -1;
    return [...items].sort((a, b) => {
        if (sortBy === "Host") return a.host.localeCompare(b.host) * dir;
        if (sortBy === "Count") return (Number(a.failedCount) - Number(b.failedCount)) * dir;
        return (new Date(a.time).getTime() - new Date(b.time).getTime()) * dir;
    });
}

function FailedHistory() {
    const { t: uiT } = useTranslation('ui');
    const { t: detailT } = useTranslation('connections');

    const [sortBy, setSortBy] = useState("Time");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [filter, setFilter] = useState("");
    const [info, setInfo] = useState<{ data?: FailedHistoryItem, show: boolean }>({ show: false });
    const { data, error, isLoading, isValidating, mutate } = useSWR(keys.connections.failed, getFailedHistory);

    const values = useMemo(() => {
        const items = (data?.items ?? []).filter(v => matchesHistorySearch(filter, v.host, v.error, v.process));
        return sortFailedHistory(items, sortBy, sortOrder);
    }, [data, filter, sortBy, sortOrder]);

    const pageSize = 30;
    const resetKey = JSON.stringify([filter, sortBy, sortOrder]);
    const { page, setPage } = usePagination(values.length, pageSize, resetKey);

    if (error) return <Loading code={error.code} onRetry={() => void mutate()}>{error.msg}</Loading>

    const paginatedItems = values.slice((page - 1) * pageSize, page * pageSize);
    const columns: HistoryColumn<FailedHistoryItem>[] = [
        { id: "host", header: uiT("host"), width: "minmax(0,1fr)", role: "primary", sortKey: "Host",
          label: v => `${uiT("failureDetails")}: ${v.host}`,
          cell: v => <HistoryTitle title={v.host} detail={v.error || "Unknown Error"} detailTone="danger" /> },
        { id: "protocol", header: uiT("protocol"), width: "4.5rem", mono: true, cell: v => formatProtocolLabel(v.protocol) },
        { id: "failures", header: uiT("failures"), width: "5rem", numeric: true, mono: true, sortKey: "Count", tone: "warning",
          cell: v => Number(v.failedCount).toLocaleString(), mobileCell: v => uiT("failedBadge", { count: Number(v.failedCount) }) },
        { id: "time", header: uiT("time"), width: "9.5rem", numeric: true, mono: true, role: "aside", sortKey: "Time",
          cell: v => formatHistoryTime(new Date(v.time)) },
    ];
    const sort = (field: string) => { const next = nextHistorySort(field, sortBy, sortOrder); setSortBy(next.sortBy); setSortOrder(next.sortOrder); };

    return (
        <MainContainer className="flex min-h-full min-w-0 flex-col">
            <Modal open={info.show} onOpenChange={(open) => !open && setInfo({ ...info, show: false })}>
                <ModalContent mobileSheet>
                    <ModalHeader closeButton><ModalTitle className="font-bold">{uiT("failureDetails")}</ModalTitle></ModalHeader>
                    <ModalBody>
                        {info.data && <div className="space-y-4">
                            <ConnectionActions host={info.data.host.replace(/^([^:]+):\d+$/, "$1")} process={info.data.process} />
                            <DataSection title={detailT("detail.Basic")}>
                                <DataListItem label={uiT("failures")} value={info.data.failedCount} />
                                <DataListItem label={uiT("timestamp")} value={new Date(info.data.time).toLocaleString()} />
                                <DataListItem label={uiT("host")} value={info.data.host} />
                                <DataListItem label={uiT("network")} value={formatProtocolLabel(info.data.protocol)} />
                                <DataListItem label={uiT("lastError")} value={info.data.error} />
                            </DataSection>
                            {info.data.process && <DataSection title={detailT("detail.Process")}><DataListItem label={uiT("process")} value={info.data.process} /></DataSection>}
                        </div>}
                    </ModalBody>
                    <ModalFooter className="border-0 max-md:hidden"><Button className="w-full" onClick={() => setInfo({ ...info, show: false })}>{uiT("close")}</Button></ModalFooter>
                </ModalContent>
            </Modal>

            <PageHeader
                title={uiT("failedConnections")}
                className="mb-4"
                stickyActions
                description={<span className="flex min-h-4 items-center text-xs">{data && <><Bug className="mr-1.5 text-ui-danger" size={14} /><span>{uiT("failureCount", { count: values.length })}</span></>}</span>}
                actions={<HistoryToolbar
                    onSearch={setFilter}
                    onRefresh={() => void mutate()}
                    refreshing={isValidating}
                    sortOrder={sortOrder}
                    onSortOrderChange={setSortOrder}
                    sortBy={sortBy}
                    onSortByChange={setSortBy}
                    sortOptions={[
                        { value: "Time", label: uiT("time") },
                        { value: "Host", label: uiT("host") },
                        { value: "Count", label: uiT("count") },
                    ]}
                />}
            />

            {isLoading || data === undefined ? <HistoryListSkeleton /> : <HistoryList
                label={uiT("failedConnections")}
                items={paginatedItems}
                columns={columns}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={sort}
                getKey={(v) => `${v.host}-${v.time}`}
                onClickItem={(item) => setInfo({ show: true, data: item })}
                page={page}
                totalItems={values.length}
                pageSize={pageSize}
                onPageChange={setPage}
                resetKey={resetKey}
            />}
        </MainContainer>
    );
}

export default FailedHistory;
