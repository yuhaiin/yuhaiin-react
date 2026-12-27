import { keys } from '@/api/keys';
import { errorOf, errorRaw } from "@/common/error";
import { PageHeader } from '@/component/v2/page-header';
import { DetailBack } from '@/component/v2/detail-back';
import { useTranslation } from 'react-i18next';
import { PeerTunnelPeers } from "./peer-tunnel-peers";
import NodeImportModal from "./NodeImportModal";
import { getNodeStatuses } from "@/api/node-observability";
import { deleteNode, getNode, latencyNode, listNodeGroups, listNodes, selectedNodes, useNode as selectNode, type NodeLatencyType } from "@/api/nodes";
import {
    LatencyDNSUrlDefault,
    LatencyDNSUrlKey,
    LatencyHTTPUrlDefault,
    LatencyHTTPUrlKey,
    LatencyIPUrlDefault,
    LatencyIPUrlKey,
    LatencyIPv6Default,
    LatencyIPv6Key,
    LatencyStunTCPUrlDefault,
    LatencyStunTCPUrlKey,
    LatencyStunUrlDefault,
    LatencyStunUrlKey,
    normalizeLatencyDNSUrl,
} from "@/common/apiurl";
import { allowNavigation } from "@/hooks/navigation-guard";
import { navigation } from "@/hooks/navigation";
import { parentLocation, useWorkspaceNavigation } from "@/hooks/use-workspace-navigation";
import { useServerPageClamp } from "@/hooks/use-pagination";
import { useAsyncAction } from "@/hooks/use-editor-draft";
import { Button } from "@/component/v2/button";
import { MainContainer } from "@/component/v2/card";
import { WorkspaceDetail, WorkspaceDirectory, WorkspaceLayout } from "@/component/workspace-layout";
import { Input } from "@/component/v2/input";
import { GlobalToastContext } from "@/component/v2/toast";
import { nodeGroupName, type Node } from "@/contract/node";
import { ChevronLeft, ChevronRight, Network, Plus, Search, Upload } from "lucide-react";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { useDebounceValue, useLocalStorage } from "usehooks-ts";
import { VList } from "virtua";
import Loading, { Error as ErrorDisplay } from "../../component/v2/loading";
import { NodeModal } from "../node/modal";
import { GROUP_VIRTUALIZE_THRESHOLD, GroupPicker } from "./group-picker";
import { type NodeLatencyState, latencyResultValue, pruneLatencyMap, clearBusyLatency, pruneBusyLatency } from "./latency";
import { NodeDirectoryItem } from "./node-directory-item";
import { NodeOverview } from "./node-overview";

const NODE_PAGE_SIZE = 80;

export default function Group() {
    const { t: uiT } = useTranslation('ui');
    const { t } = useTranslation('routing');
    const { t: commonT } = useTranslation('common');

    const ctx = useContext(GlobalToastContext);
    const [editorState, setEditorState] = useState({ dirty: false, pending: false });
    const [autoSelect, setAutoSelect] = useState<string>();
    // The open node lives in the URL (`?node=`, `?new=node`): Back/Forward and reload restore it.
    const workspace = useWorkspaceNavigation('node', { autoSelect });
    const linkedId = workspace.id || null;
    const showdata = { show: workspace.creating || Boolean(workspace.id), id: workspace.id, new: workspace.creating };
    const [importOpen, setImportOpen] = useState(false);
    const [preferredGroup, setSelectedGroup] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [debouncedQuery] = useDebounceValue(query.trim(), 250);
    const querySettled = debouncedQuery === query.trim();
    const [selectedPreview, setSelectedPreview] = useState<Node>();
    // Immediate test results are ephemeral; the backend stores authoritative
    // probe results for all browsers and application restarts.
    const [latency, setLatency] = useState<Record<string, NodeLatencyState>>({});
    const [busyLatency, setBusyLatency] = useState<Record<string, Partial<Record<NodeLatencyType, boolean>>>>({});
    const [latencyHTTP] = useLocalStorage(LatencyHTTPUrlKey, LatencyHTTPUrlDefault);
    const [latencyDNS] = useLocalStorage(LatencyDNSUrlKey, LatencyDNSUrlDefault);
    const [latencyIPv6] = useLocalStorage(LatencyIPv6Key, LatencyIPv6Default);
    const [latencyIPUrl] = useLocalStorage(LatencyIPUrlKey, LatencyIPUrlDefault);
    const [latencyStunUrl] = useLocalStorage(LatencyStunUrlKey, LatencyStunUrlDefault);
    const [latencyStunTCPUrl] = useLocalStorage(LatencyStunTCPUrlKey, LatencyStunTCPUrlDefault);
    const { data: defaults, error: defaultsError, isLoading: defaultsLoading, mutate: mutateDefaults } = useSWR(keys.nodes.selected, selectedNodes, { revalidateOnFocus: false });
    const { data: routeNode, isLoading: routeNodeLoading } = useSWR(linkedId ? keys.nodes.detail(linkedId) : null, () => getNode(linkedId!), { revalidateOnFocus: false });
    const { pending: using, run: runUse } = useAsyncAction(error => ctx.Error(errorOf(error)?.msg ?? t("defaultNodeFailed")));
    const { data: groupData, error: groupsError, mutate: mutateGroups } = useSWR(keys.nodes.groups, listNodeGroups, { revalidateOnFocus: false });
    const groups = useMemo(() => groupData?.items.map(group => group.name) ?? [], [groupData]);
    // Open on the linked node's group, then the default node's. Decided once per
    // visit, so later changes to the default never move the list being browsed.
    const inferringGroup = !preferredGroup && (defaultsLoading || routeNodeLoading);
    if (!preferredGroup && !inferringGroup && groups.length) {
        const known = [routeNode, defaults?.tcp].find(node => node && groups.includes(nodeGroupName(node)));
        setSelectedGroup(known ? nodeGroupName(known) : groups[0]);
    }
    const selectedGroup = groups.includes(preferredGroup) ? preferredGroup : groups[0] ?? '';
    const groupCounts = useMemo(() => new Map(groupData?.items.map(group => [group.name, group.count])), [groupData]);
    const nodeCount = groupData?.items.reduce((sum, group) => sum + group.count, 0) ?? 0;
    const { data, error, isLoading, mutate } = useSWR(
        selectedGroup && querySettled && !inferringGroup ? keys.nodes.list({ group: selectedGroup, page, pageSize: NODE_PAGE_SIZE, query: debouncedQuery }) : null,
        () => listNodes({ group: selectedGroup, page, pageSize: NODE_PAGE_SIZE, query: debouncedQuery }),
        { revalidateOnFocus: false, keepPreviousData: false },
    );
    useServerPageClamp(data?.page, page, setPage);
    const apiError = errorOf(groupsError || error);
    const items = useMemo(() => data?.items ?? [], [data?.items]);
    const { data: linkedNode } = useSWR(showdata.show && !showdata.new && showdata.id && selectedPreview?.id !== showdata.id && !items.some(item => item.id === showdata.id)
        ? keys.nodes.detail(showdata.id) : null, () => getNode(showdata.id), { revalidateOnFocus: false });
    const selectedItem = selectedPreview?.id === showdata.id ? selectedPreview : items.find(item => item.id === showdata.id) ?? linkedNode;
    const nodeIds = useMemo(() => [...new Set([...items.map(item => item.id), ...(selectedItem ? [selectedItem.id] : [])])], [items, selectedItem]);
    const nodeIdsRef = useRef<string[]>([]);
    const { data: nodeStatuses, error: statusesError, mutate: mutateNodeStatuses } = useSWR(
        nodeIds.length ? keys.nodes.statuses(nodeIds) : null,
        () => getNodeStatuses(nodeIds),
        { refreshInterval: 5000, revalidateOnFocus: true },
    );
    const groupItems = items;
    const modalGroups = useMemo(
        () => selectedGroup
            ? [selectedGroup, ...groups.filter(group => group !== selectedGroup)]
            : ["manual", ...groups.filter(group => group !== "manual")],
        [groups, selectedGroup],
    );

    // Derive visible results from the current node set. Do not trigger another
    // synchronous render when SWR updates its data or removes a node.
    const visibleLatency = useMemo(() => {
        const serverResults: Record<string, NodeLatencyState> = {};
        for (const id of nodeIds) {
            const probes = nodeStatuses?.[id]?.probes;
            if (!probes) continue;
            serverResults[id] = {};
            for (const [kind, observation] of Object.entries(probes)) {
                const uiKind = kind === "doq" || kind === "dns" ? "udp" : kind;
                if (uiKind === "tcp" || uiKind === "udp" || uiKind === "ip" || uiKind === "stun" || uiKind === "stun_tcp") {
                    serverResults[id][uiKind] = latencyResultValue(observation.result);
                }
            }
        }
        return data ? pruneLatencyMap({ ...serverResults, ...latency }, nodeIds) : { ...serverResults, ...latency };
    }, [data, latency, nodeIds, nodeStatuses]);
    const visibleBusyLatency = useMemo(() => data ? pruneBusyLatency(busyLatency, nodeIds) : busyLatency, [data, busyLatency, nodeIds]);
    useEffect(() => { nodeIdsRef.current = data ? nodeIds : []; }, [data, nodeIds]);

    // Desktop fills the empty detail pane by replacing the entry; it adds no history.
    const autoNode = groupItems.length && debouncedQuery === query.trim()
        ? (!debouncedQuery && defaults?.tcp && nodeGroupName(defaults.tcp) === selectedGroup ? defaults.tcp : groupItems[0]) : undefined;
    if (autoNode?.id !== autoSelect) setAutoSelect(autoNode?.id);

    if (groupsError && !groupData && apiError) return <ErrorDisplay statusCode={apiError.code} title={apiError.msg} raw={errorRaw(apiError.raw)} />;
    if (!groupData || inferringGroup) return <Loading />;

    const closeDetails = () => {
        setSelectedPreview(undefined);
        setEditorState({ dirty: false, pending: false });
        workspace.close();
    };
    const openNode = async (id: string) => {
        const preview = items.find(item => item.id === id);
        if (await workspace.open(id)) setSelectedPreview(preview);
    };
    const deleteCurrentNode = async () => {
        await deleteNode(showdata.id);
        ctx.Info(t('nodeRemoved'));
        closeDetails();
        await Promise.all([mutate(), mutateGroups()]);
    };
    const handleCreate = async () => { await workspace.create(); };
    const changeGroup = async (group: string) => {
        if (group === selectedGroup || !await allowNavigation()) return;
        setSelectedGroup(group);
        setPage(1);
        setQuery('');
        setSelectedPreview(undefined);
        setEditorState({ dirty: false, pending: false });
        // A filter, not a step: drop the open node from this entry; desktop re-selects.
        navigation.replace(parentLocation(navigation.current.location, 'node'));
    };
    const handleUse = (id: string) => {
        void runUse(async () => {
            await selectNode(id);
            void mutateDefaults();
            ctx.Info(t('defaultNodeUpdated'));
        });
    };
    const backToNodes = async () => { if (await allowNavigation()) closeDetails(); };

    const handleLatency = (id: string, type: NodeLatencyType) => {
        setBusyLatency((prev) => ({ ...prev, [id]: { ...prev[id], [type]: true } }));
        latencyNode(id, type, {
            tcpURL: latencyHTTP,
            udpHost: normalizeLatencyDNSUrl(latencyDNS),
            ipURL: latencyIPUrl,
            stunHost: latencyStunUrl,
            stunTCPHost: latencyStunTCPUrl,
            ipv6: latencyIPv6,
        })
            .then((result) => {
                setLatency((prev) => pruneLatencyMap(
                    { ...prev, [id]: { ...prev[id], [type]: latencyResultValue(result) } },
                    [id, ...nodeIdsRef.current, ...Object.keys(prev)],
                ));
                if (!result.ok) ctx.Error(result.error ?? "Latency failed");
            })
            .catch((err: unknown) => {
                const apiErr = errorOf(err);
                setLatency((prev) => pruneLatencyMap(
                    { ...prev, [id]: { ...prev[id], [type]: { error: apiErr?.msg ?? "error" } } },
                    [id, ...nodeIdsRef.current, ...Object.keys(prev)],
                ));
                ctx.Error(apiErr?.msg ?? "Latency failed");
            })
            .finally(() => {
                setBusyLatency((prev) => clearBusyLatency(prev, id, type));
                void mutateNodeStatuses();
            });
    };

    return <MainContainer className="max-w-[1440px]">
        <NodeImportModal show={importOpen} group={selectedGroup || 'manual'} onHide={() => setImportOpen(false)} onChanged={() => { void mutate(); void mutateGroups(); }} onSaved={() => setImportOpen(false)} />
        <PageHeader title={t('nodesTask')} description={`${t('nodeCount', { count: nodeCount })} · ${t('groupCount', { count: groups.length })}`} className={showdata.show ? 'max-md:hidden' : undefined} actions={<><PeerTunnelPeers /><Button permission="nodes:write" variant="outline-secondary" disabled={editorState.pending} onClick={() => setImportOpen(true)}><Upload className="mr-1.5" size={16} />{uiT('import')}</Button><Button permission="nodes:write" variant="primary" onClick={handleCreate} disabled={editorState.pending || showdata.new}><Plus className="mr-1.5" size={16} />{uiT('new')}</Button></>} />
        {groups.length === 0 && !showdata.show ? <div className="rounded-ui-lg border border-dashed border-ui-border px-4 py-10 text-center">
            <Network className="mx-auto mb-3 text-ui-primary" size={28} aria-hidden="true" /><h2 className="text-sm font-medium text-ui-heading">{uiT('noOutboundGroupsYet')}</h2>
            <p className="mt-1 text-xs text-ui-muted">{uiT('createANodeOrImportJsonToGetStarted')}</p><Button permission="nodes:write" className="mt-4 gap-2" variant="primary" onClick={handleCreate}><Plus size={16} />{uiT('newNode')}</Button>
        </div> : <WorkspaceLayout>
            <WorkspaceDirectory label={t('nodeDirectory')} hiddenOnMobile={showdata.show}>
                <div className="mb-2 space-y-2 border-b border-ui-border/50 px-1 pb-3">
                    <GroupPicker groups={groups} counts={groupCounts} value={selectedGroup} onChange={changeGroup} />
                    <div className="relative"><Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ui-muted" /><Input aria-label={uiT('searchNodes')} value={query} onChange={e => { setPage(1); setQuery(e.target.value); }} placeholder={uiT('searchNodes')} className="h-8 border-transparent bg-ui-surface-muted/70 pl-9 text-xs shadow-none focus:border-ui-primary/40 focus:bg-ui-surface" /></div>
                </div>
                {apiError ? <ErrorDisplay statusCode={apiError.code} title={apiError.msg} raw={errorRaw(apiError.raw)} /> : isLoading || !querySettled ? <Loading /> : groupItems.length === 0 ? <p className="px-3 py-8 text-center text-sm text-ui-muted">{t(query.trim() ? 'noMatchingNodes' : 'noGroupNodes')}</p> :
                    groupItems.length > GROUP_VIRTUALIZE_THRESHOLD ? <VList data={groupItems} itemSize={57} bufferSize={456} style={{ height: 'var(--node-list-height)', width: '100%' }}
                        // Phones get a list that fills the screen under the group picker instead of a short inner box.
                        className="[--node-list-height:min(72vh,900px)] max-md:[--node-list-height:max(320px,calc(100dvh-var(--mobile-app-bar-height)-env(safe-area-inset-top)-var(--bottom-nav-space)-190px))]">
                        {item => <NodeDirectoryItem key={item.id} item={item} selected={!showdata.new && showdata.id === item.id} onOpen={() => openNode(item.id)} latency={visibleLatency[item.id]} busy={visibleBusyLatency[item.id]} defaults={defaults} runtime={nodeStatuses?.[item.id]} />}
                    </VList> : <div className="md:max-h-[min(72vh,900px)] md:overflow-y-auto md:overscroll-contain">{groupItems.map(item => <NodeDirectoryItem key={item.id} item={item} selected={!showdata.new && showdata.id === item.id} onOpen={() => openNode(item.id)} latency={visibleLatency[item.id]} busy={visibleBusyLatency[item.id]} defaults={defaults} runtime={nodeStatuses?.[item.id]} />)}</div>}
                {data && data.page.total > (data.page.pageSize || NODE_PAGE_SIZE) && <div className="flex items-center justify-center gap-3 border-t border-ui-border/60 pt-3">
                    <Button type="button" size="icon" variant="outline-secondary" className="h-8 w-8 max-md:h-11 max-md:w-11" aria-label={commonT('pagination.previous')} disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" /></Button>
                    <span className="text-xs tabular-nums text-ui-muted">{page} / {Math.ceil(data.page.total / (data.page.pageSize || NODE_PAGE_SIZE))}</span>
                    <Button type="button" size="icon" variant="outline-secondary" className="h-8 w-8 max-md:h-11 max-md:w-11" aria-label={commonT('pagination.next')} disabled={page >= Math.ceil(data.page.total / (data.page.pageSize || NODE_PAGE_SIZE))} onClick={() => setPage(page + 1)}><ChevronRight size={16} aria-hidden="true" /></Button>
                </div>}
            </WorkspaceDirectory>
            <WorkspaceDetail hiddenOnMobile={!showdata.show} transitionKey={showdata.new ? 'new-node' : showdata.id}>
                {showdata.show ? <>
                    {selectedItem && !showdata.new ? <NodeOverview item={selectedItem} latency={visibleLatency[selectedItem.id]} busy={visibleBusyLatency[selectedItem.id]} defaults={defaults} using={using} locked={editorState.dirty || editorState.pending}
                        runtime={nodeStatuses?.[selectedItem.id]} runtimeError={statusesError ? t("outboundStatusError") : undefined}
                        onLatency={type => handleLatency(selectedItem.id, type)} onUse={() => handleUse(selectedItem.id)} onBack={backToNodes} /> : <header className="mb-5 border-b border-ui-border/60 pb-5"><DetailBack label={t('backToNodes')} onBack={backToNodes} /><h2 className="break-words text-xl font-medium text-ui-heading">{showdata.new ? uiT('newNode') : t('nodeDetails')}</h2></header>}
                    {defaultsError && <div role="alert" className="mb-4 text-sm text-ui-danger">{t('defaultNodeStateFailed')} <Button size="sm" onClick={() => void mutateDefaults()}>{t('retry')}</Button></div>}
                    <NodeModal node={selectedItem} key={showdata.new ? 'new-node' : showdata.id} show id={showdata.id} isNew={showdata.new} editable presentation="inline" groups={modalGroups} onStateChange={setEditorState}
                        onChanged={node => { setSelectedPreview(node); void mutate(); }}
                        onSave={node => { setSelectedPreview(node); setSelectedGroup(node.group || 'manual'); workspace.saved(node.id); void mutateDefaults(); }}
                        onHide={saved => { if (!saved) closeDetails(); }} onDelete={showdata.new ? undefined : deleteCurrentNode} />
                </> : <div className="flex min-h-80 flex-col items-center justify-center gap-3 p-6 text-center text-ui-muted"><Network size={28} aria-hidden="true" /><h2 className="text-lg font-medium text-ui-heading">{t('selectNode')}</h2><p className="max-w-sm text-sm">{t('selectNodeHelp')}</p><Button permission="nodes:write" variant="outline-primary" className="gap-2" onClick={handleCreate}><Plus size={16} />{uiT('newNode')}</Button></div>}
            </WorkspaceDetail>
        </WorkspaceLayout>}
    </MainContainer>;
}
