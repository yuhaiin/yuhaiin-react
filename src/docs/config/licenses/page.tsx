import { keys } from '@/api/keys';
import { PageHeader } from '@/component/v2/page-header';
import { useTranslation } from 'react-i18next';

import { getLicenses } from "@/api/tools";
import { Badge } from "@/component/v2/badge";
import { Card, CardBody, CardHeader, MainContainer } from '@/component/v2/card';
import { IconBox } from '@/component/v2/icon-box';
import { ListItem } from '@/component/v2/list-item';
import { ToggleGroup, ToggleItem } from "@/component/v2/togglegroup";
import type { License } from "@/contract/tools";
import { FileText, Heart, Link, ShieldCheck } from "lucide-react";
import { FC, useState } from "react";
import useSWR from "swr";
import Loading, { Error } from "../../../component/v2/loading";

const LicenseItem: FC<{ item: License, index: number }> = ({ item, index }) => {
    const { t: uiT } = useTranslation('ui');

    return (
        <div className="col-span-1">
            <ListItem className="cursor-default">
                <div className="flex min-w-0 flex-grow items-center gap-3 overflow-hidden">
                    {/* Index or Icon */}
                    <div className="bg-ui-primary-soft text-ui-primary rounded-full flex items-center justify-center flex-shrink-0 w-8 h-8 text-[0.85rem] font-bold">
                        {index + 1}
                    </div>

                    {/* Content */}
                    <div className="flex flex-col overflow-hidden min-w-0">
                        <div className="mb-1 flex min-w-0 items-center gap-2">
                            <span className="min-w-0 truncate font-bold">{item.name}</span>
                            <Badge variant="secondary" className="shrink-0 px-2 py-1 text-xs">
                                {item.license}
                            </Badge>
                        </div>

                        <div className="flex flex-col gap-1">
                            <a href={item.url} target="_blank" rel="noreferrer"
                                className="flex items-center text-ui-muted text-sm no-underline font-mono opacity-75 hover:opacity-100 min-w-0">
                                <Link className="mr-1 shrink-0" size={14} />
                                <span className="truncate">{item.url}</span>
                            </a>
                            <a href={item.licenseUrl} target="_blank" rel="noreferrer"
                                className="flex items-center text-ui-muted text-sm no-underline font-mono opacity-75 min-w-0">
                                <ShieldCheck className="mr-1 shrink-0" size={14} />
                                <span className="truncate">{uiT("licenseSource")}</span>
                            </a>
                        </div>
                    </div>
                </div>
            </ListItem>
        </div>
    );
};

const LicensesList: FC<{ value: License[] }> = ({ value }) => {
    return (
        <div className="grid grid-cols-1 gap-2">
            {value.map((v, i) => (
                <LicenseItem key={i} item={v} index={i} />
            ))}
        </div>
    );
};

export default function Licenses() {
    const { t: uiT } = useTranslation('ui');

    const { data, isLoading, error } = useSWR(keys.licenses, getLicenses, { revalidateOnFocus: false });
    const [activeTab, setActiveTab] = useState("yuhaiin");

    if (error !== undefined) return <Error statusCode={error.code} title={error.msg} />
    if (isLoading || !data) return <Loading />

    const currentList = activeTab === "yuhaiin" ? data.yuhaiin : data.android;

    return (
        <MainContainer className="h-full min-h-0 flex flex-col">
            <PageHeader title={uiT("licenses")} className="shrink-0 lg:mb-3" />
            <Card noMargin className="flex-1 min-h-0">
                <CardHeader className="shrink-0 py-3">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center w-full gap-3">
                        <div className="w-full min-w-0 md:flex-1">
                            <IconBox
                                icon={FileText}
                                tone="success"
                                title={`Open Source Licenses (${currentList.length})`}
                                description={uiT("thirdPartyCreditsAndLegalInfo")}
                            />
                        </div>

                        {/* Top-mounted Tab Navigation styled as a modern toggle bar */}
                        <div className="inline-flex w-full min-w-0 rounded-lg bg-transparent p-1 sm:w-auto sm:min-w-[220px]">
                            <ToggleGroup
                                type="single"
                                value={activeTab}
                                onValueChange={(v) => v && setActiveTab(v)}
                                className="w-full"
                            >
                                <ToggleItem value="yuhaiin" className="flex-grow py-1 px-3 text-[0.85rem]">
                                    {uiT("core")}</ToggleItem>
                                <ToggleItem value="android" className="flex-grow py-1 px-3 text-[0.85rem]">
                                    {uiT("android")}</ToggleItem>
                            </ToggleGroup>
                        </div>
                    </div>
                </CardHeader>

                <CardBody className="flex-1 min-h-0 !p-0 overflow-hidden rounded-b-[inherit]">
                    <div key={activeTab} role="region" aria-label="Open Source Licenses" tabIndex={0} className="h-full overflow-y-auto overscroll-contain p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-focus">
                        <LicensesList value={currentList} />
                    </div>
                </CardBody>
            </Card>

            <div className="shrink-0 text-center mt-1 opacity-50">
                <small className="text-ui-muted">
                    <Heart className="text-red-500 mr-1 inline" fill="currentColor" />
                    {uiT("builtWithLoveAndOpenSourceSoftware")}</small>
            </div>
        </MainContainer>
    );
}
