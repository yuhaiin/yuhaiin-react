import { keys } from '@/api/keys';
import { PageHeader } from '@/component/v2/page-header';
import { useTranslation } from 'react-i18next';

import { getGatewayConfig } from '@/api/gateway';
import { testRule } from '@/api/route';
import { Badge } from '@/component/v2/badge';
import { Button } from '@/component/v2/button';
import { Card, CardBody, CardHeader, MainContainer, SettingsBox } from '@/component/v2/card';
import { IconBox } from '@/component/v2/icon-box';
import { Input } from '@/component/v2/input';
import { Spinner } from '@/component/v2/spinner';
import { GlobalToastContext } from '@/component/v2/toast';
import type { RuleTestResponse } from '@/contract/route';
import { httpRuleTesterHref, routingTestQuery } from '@/docs/gateway/test-links';
import { useHashSearch } from '@/hooks/useHashLocation';
import { ArrowRight, CheckCircle2, Clipboard, ClipboardCheck, ClipboardList, GitBranch, Info, ListChecks, Network, Play, Tags, Terminal, XCircle } from 'lucide-react';
import { type ElementType, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import useSWR from 'swr';
import { useClipboard } from "../../../component/v2/clipboard";

function formatTestResponse(value: RuleTestResponse): string {
    return JSON.stringify(value, (_key, v) => {
        if (typeof v === "bigint") return v.toString();
        if (v instanceof Date) return v.toISOString();
        return v;
    }, 2);
}

function displayValue(value: string | undefined): string {
    return value?.trim() || "-";
}

function ResultSection({ title, icon: Icon, children }: { title: string; icon: ElementType; children: ReactNode }) {
    return (
        <div className="rounded-ui-lg border border-ui-border bg-ui-surface-muted/60 p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-ui-heading">
                <Icon size={16} className="text-ui-primary" />
                {title}
            </div>
            {children}
        </div>
    );
}

function EmptyResult({ children }: { children: ReactNode }) {
    return (
        <div className="rounded-ui-md border border-dashed border-ui-border px-3 py-4 text-center text-sm font-medium text-ui-muted">
            {children}
        </div>
    );
}

function ChipList({ items, empty }: { items: string[]; empty: string }) {
    if (items.length === 0) return <EmptyResult>{empty}</EmptyResult>;

    return (
        <div className="flex flex-wrap gap-2">
            {items.map((item) => (
                <Badge key={item} variant="secondary" className="max-w-full font-mono">
                    <span className="truncate">{item}</span>
                </Badge>
            ))}
        </div>
    );
}

/** Traffic routed to an HTTP Gateway: point to the HTTP rule tester for the next step. */
function GatewayHandoff({ gatewayId, input }: { gatewayId: string; input: string }) {
    const { t: uiT } = useTranslation('ui');
    const { data } = useSWR(keys.gateway.config, getGatewayConfig, { revalidateOnFocus: false });
    const name = data?.gateways.find((g) => g.id === gatewayId)?.name || gatewayId;

    return (
        <div className="flex flex-col gap-3 rounded-ui-lg border border-ui-border bg-ui-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-2 text-sm text-ui-secondary">
                <Network size={16} className="mt-0.5 shrink-0 text-ui-primary" />
                <span>{uiT("httpGatewayHandoff", { gateway: name })}</span>
            </div>
            <Button asChild size="sm" variant="outline-secondary" className="shrink-0">
                <a href={httpRuleTesterHref(gatewayId, input)} className="gap-1">
                    {uiT("openHttpRuleTester")}<ArrowRight size={14} aria-hidden="true" />
                </a>
            </Button>
        </div>
    );
}

function ResultView({ value, input }: { value: RuleTestResponse; input: string }) {
    const { t: uiT } = useTranslation('ui');

    const hasHistory = value.matchResult.length > 0;
    const gatewayId = value.target.type === "gateway" ? value.target.id ?? "" : "";

    return (
        <div className="grid gap-4">
            {gatewayId && <GatewayHandoff gatewayId={gatewayId} input={input} />}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-ui-lg border border-ui-border bg-ui-surface px-4 py-3">
                    <div className="mb-1 text-xs font-medium text-ui-muted">{uiT("mode")}</div>
                    <Badge variant="info" className="text-sm">{displayValue(value.mode)}</Badge>
                </div>
                <div className="rounded-ui-lg border border-ui-border bg-ui-surface px-4 py-3">
                    <div className="mb-1 text-xs font-medium text-ui-muted">{uiT("outbound6")}</div>
                    <div className="truncate font-semibold text-ui-heading">{displayValue(value.target.id)}</div>
                </div>
                <div className="rounded-ui-lg border border-ui-border bg-ui-surface px-4 py-3">
                    <div className="mb-1 text-xs font-medium text-ui-muted">{uiT("resolver")}</div>
                    <div className="truncate font-semibold text-ui-heading">{displayValue(value.resolver)}</div>
                </div>
                <div className="rounded-ui-lg border border-ui-border bg-ui-surface px-4 py-3">
                    <div className="mb-1 text-xs font-medium text-ui-muted">{uiT("afterAddress")}</div>
                    <div className="truncate font-mono font-semibold text-ui-heading">{displayValue(value.afterAddr)}</div>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <ResultSection title={uiT("matchedLists")} icon={ListChecks}>
                    <ChipList items={(value.lists ?? []).map(id => value.listNames?.[id] || id)} empty="No matched lists." />
                </ResultSection>

                <ResultSection title={uiT("resolvedIps")} icon={Tags}>
                    <ChipList items={value.ips ?? []} empty="No resolved IPs." />
                </ResultSection>
            </div>

            <ResultSection title={uiT("matchHistory")} icon={GitBranch}>
                {!hasHistory ? (
                    <EmptyResult>{uiT("noMatchHistory")}</EmptyResult>
                ) : (
                    <div className="grid gap-3">
                        {value.matchResult.map((result, index) => (
                            <div key={`${result.ruleName}-${index}`} className="rounded-ui-md border border-ui-border bg-ui-surface px-3 py-3">
                                <div className="mb-2 flex min-w-0 items-center gap-2">
                                    <Badge variant="secondary">#{index + 1}</Badge>
                                    <span className="truncate font-bold text-ui-heading">{displayValue(result.ruleName)}</span>
                                </div>
                                {result.history.length === 0 ? (
                                    <div className="text-sm font-medium text-ui-muted">{uiT("noListChecks")}</div>
                                ) : (
                                    <div className="flex flex-wrap gap-2">
                                        {result.history.map((history) => (
                                            <Badge key={`${result.ruleName}-${history.listName}`} variant={history.matched ? "success" : "secondary"} className="max-w-full gap-1 font-mono">
                                                {history.matched ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                                                <span className="truncate">{history.listName}</span>
                                            </Badge>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </ResultSection>
        </div>
    );
}

function Test() {
    const { t: uiT } = useTranslation('ui');

    const ctx = useContext(GlobalToastContext);
    // The HTTP rule tester links here with `?q=<host>`: fill it in and run it.
    const linked = routingTestQuery(useHashSearch());
    const [value, setValue] = useState(linked);
    const [seenLink, setSeenLink] = useState(linked);
    if (linked !== seenLink) {
        setSeenLink(linked);
        if (linked) setValue(linked);
    }
    const [resp, setResp] = useState<RuleTestResponse | undefined>(undefined);
    const [tested, setTested] = useState("");
    const [testing, setTesting] = useState(false);

    // Clipboard hook for copying results
    const { copy, copied, manualCopyModal } = useClipboard({ usePromptAsFallback: true });

    useEffect(() => {
        if (copied) ctx.Info("Result copied to clipboard!");
    }, [copied, ctx]);

    const runTest = useCallback((input: string) => {
        if (!input.trim()) return;

        setTesting(true);
        setResp(undefined);
        setTested(input.trim());

        testRule(input)
            .then(setResp)
            .catch((error) => ctx.Error(`Test failed: ${error.code ?? 500} | ${error.msg ?? error}`))
            .finally(() => setTesting(false));
    }, [ctx]);

    const handleTest = useCallback(() => runTest(value), [runTest, value]);

    useEffect(() => {
        // Running the linked query calls the backend; its loading state is set here on purpose.
        // oxlint-disable-next-line react/set-state-in-effect
        if (linked) runTest(linked);
    }, [linked, runTest]);

    return (
        <MainContainer>
            <PageHeader title={uiT("testRoute")} />
            {manualCopyModal}

            {/* 1. Input Card */}
            <Card className="mb-4">
                <CardHeader>
                    <IconBox icon={Terminal} tone="warning" title={uiT("ruleTesting")} description={uiT("simulateTrafficToVerifyRouting")} />
                </CardHeader>
                <CardBody className="p-6">
                    <p className="text-xs text-ui-muted mb-6 px-1">
                        {uiT("enterADomainOrIpAddressBelowToSeeWhichRuleAndOutboundNodeWouldBeSelected")}</p>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Input
                            placeholder={uiT("eGWwwGoogleComOr")}
                            value={value}
                            className="flex-grow"
                            onChange={(e) => setValue(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleTest(); }}
                        />
                        <Button
                            onClick={handleTest}
                            disabled={testing || !value.trim()}
                            className="w-full shrink-0 sm:w-auto sm:min-w-[100px]"
                        >
                            {testing ? <Spinner size="sm" /> : <><Play className="mr-1" size={16} /> {uiT("run")}</>}
                        </Button>
                    </div>
                </CardBody>
            </Card>

            {/* 2. Loading State */}
            {
                testing && (
                    <div className="text-center py-12">
                        <Spinner size="md" className="mb-3" />
                        <div className="text-ui-muted text-xs font-medium">{uiT("analyzingRoutingTable")}</div>
                    </div>
                )
            }

            {/* 3. Result Card */}
            {
                resp && !testing &&
                <Card className="animate-dataUpdate">
                    <CardHeader>
                        <IconBox icon={ClipboardList} tone="success" title={uiT("analysisResult")} description={uiT("rawDecisionPathMetadata")} />

                        <Button
                            size="sm"
                            onClick={() => copy(formatTestResponse(resp))}
                        >
                            {copied ? <ClipboardCheck size={16} /> : <Clipboard size={16} />}
                        </Button>
                    </CardHeader>
                    <CardBody>
                        <SettingsBox>
                            <ResultView value={resp} input={tested} />
                        </SettingsBox>
                    </CardBody>
                </Card>
            }

            <div className="flex justify-center mt-6 opacity-50 pb-12">
                <small className="text-ui-muted italic flex items-center">
                    <Info className="mr-1" size={14} />
                    {uiT("thisToolTestsTheCoreLogicUsingTheCurrentActiveConfiguration")}</small>
            </div>
        </MainContainer >
    );
}

export default Test;
