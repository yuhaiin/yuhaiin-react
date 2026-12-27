import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/component/v2/accordion";
import { Button } from "@/component/v2/button";
import type { NodeProtocol, NodeProtocolType } from "@/contract/node";
import { createDefaultProtocol, normalizeProtocol } from "@/contract/node";
import { ArrowDown, ArrowUp, ChevronRight, Plus, Replace, Trash } from "lucide-react";
import { confirmAction } from "@/component/v2/confirmation";
import { Dropdown, DropdownContent, DropdownItem, DropdownLabel, DropdownTrigger } from "@/component/v2/dropdown";
import { protocolGroupOrder, protocolsByGroup, useProtocolLabels } from "./protocol-catalog";
import { FC, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ProtocolConfigEditor } from "./protocol-form";
import { protocolSummary } from "./protocol-summary";

/** Grouped protocol menu used to add a step or change a step's type. */
const ProtocolTypeMenu: FC<{ trigger: ReactNode; onSelect: (type: NodeProtocolType) => void; current?: NodeProtocolType }> = ({ trigger, onSelect, current }) => {
    const labels = useProtocolLabels();
    const grouped = protocolsByGroup();
    return <Dropdown>
        <DropdownTrigger asChild>{trigger}</DropdownTrigger>
        <DropdownContent align="end" className="w-[min(320px,calc(100vw-2rem))] max-w-[calc(100vw-2rem)]">
            {protocolGroupOrder.map(group => <div key={group} role="group" aria-label={labels.group(group)}>
                <DropdownLabel>{labels.group(group)}</DropdownLabel>
                {grouped[group].map(type => <DropdownItem key={type} disabled={type === current} onSelect={() => onSelect(type)}>
                    <span className="grid min-w-0">
                        <span className="truncate">{labels.name(type)}</span>
                        {labels.help(type) && <span className="truncate text-xs text-ui-muted">{labels.help(type)}</span>}
                    </span>
                </DropdownItem>)}
            </div>)}
        </DropdownContent>
    </Dropdown>;
};

export const NodeProtocolChain: FC<{
    chain: NodeProtocol[];
    editable: boolean;
    onProtocolChange: (index: number, protocol: NodeProtocol) => void;
    onMoveProtocol: (index: number, direction: -1 | 1) => void;
    onRemoveProtocol: (index: number) => void;
    onAddProtocol: (type: NodeProtocolType) => void;
}> = ({ chain, editable, onProtocolChange, onMoveProtocol, onRemoveProtocol, onAddProtocol }) => {
    const { t: uiT } = useTranslation('ui');
    const labels = useProtocolLabels();

    const normalizedChain = chain.length > 0 ? chain.map(normalizeProtocol) : [createDefaultProtocol("direct")];
    // A single step opens directly; longer chains start collapsed so the whole chain reads at a glance.
    const [openSteps, setOpenSteps] = useState<string[]>(() => normalizedChain.length > 1 ? [] : ["item-0"]);
    const summaryLabels = { noAuth: uiT("noAuthentication"), sharedCredential: uiT("sharedCredentialShort"), via: (name: string) => uiT("viaInterface", { name }) };
    const addStep = (type: NodeProtocolType) => {
        setOpenSteps(previous => [...previous, `item-${chain.length}`]);
        onAddProtocol(type);
    };
    const changeType = async (index: number, type: NodeProtocolType) => {
        if (!await confirmAction(uiT("nodeProtocol.changeConfirm", { index: index + 1, name: labels.name(type) }))) return;
        onProtocolChange(index, createDefaultProtocol(type));
    };

    return (
        <section className="mb-3 grid gap-3" aria-label={uiT("protocolChain")}>
            <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h6 className="mb-0 text-base font-medium text-ui-heading">
                        {uiT("protocolChain")}<span className="ml-2 text-sm font-normal text-ui-muted">{uiT("stepCount", { count: normalizedChain.length })}</span>
                    </h6>
                    <p className="mt-1 text-xs text-ui-muted">{uiT("nodeProtocol.chainHelp")}</p>
                </div>
                {editable && <ProtocolTypeMenu onSelect={addStep} trigger={
                    <Button size="sm" variant="outline-secondary" className="gap-1.5"><Plus size={15} />{uiT("nodeProtocol.addStep")}</Button>
                } />}
            </header>

            <p aria-label={uiT("nodeProtocol.flow")} className="flex flex-wrap items-center gap-1 text-xs text-ui-muted">
                <span>{uiT("nodeProtocol.local")}</span>
                {normalizedChain.map((protocol, index) => <span key={index} className="inline-flex items-center gap-1">
                    <ChevronRight size={12} aria-hidden="true" />
                    <span className="rounded-full border border-ui-border px-2 py-0.5 font-medium text-ui-secondary">{labels.name(protocol.type)}</span>
                </span>)}
                <ChevronRight size={12} aria-hidden="true" />
                <span>{uiT("nodeProtocol.target")}</span>
            </p>

            <Accordion type="multiple" value={openSteps} onValueChange={setOpenSteps}>
                {normalizedChain.map((protocol, index) => {
                    const summary = protocolSummary(protocol, summaryLabels);
                    return (
                        <AccordionItem value={`item-${index}`} key={`${index}-${protocol.type}`}>
                            <AccordionTrigger>
                                <div className="flex min-w-0 flex-1 items-center gap-2">
                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ui-border text-xs font-medium tabular-nums text-ui-secondary">
                                        {index + 1}
                                    </span>
                                    <span className="shrink-0 font-medium">{labels.name(protocol.type)}</span>
                                    {summary && <span className="min-w-0 truncate text-sm font-normal text-ui-muted group-data-[state=open]:hidden">{summary}</span>}
                                </div>
                            </AccordionTrigger>
                            <AccordionContent>
                                <div className="grid gap-3 p-1">
                                    {labels.help(protocol.type) && <p className="text-xs text-ui-muted">{labels.help(protocol.type)}</p>}
                                    <ProtocolEditor
                                        value={protocol}
                                        index={index}
                                        editable={editable}
                                        onChange={(next) => onProtocolChange(index, next)}
                                    />

                                    {editable && (
                                        <div className="flex flex-wrap justify-end gap-2 border-t border-ui-border/60 pt-3">
                                            <ProtocolTypeMenu current={protocol.type} onSelect={(type) => void changeType(index, type)} trigger={
                                                <Button size="sm" variant="outline-secondary" className="mr-auto gap-1.5"><Replace size={15} />{uiT("nodeProtocol.changeType")}</Button>
                                            } />
                                            <Button size="sm" variant="outline-secondary" aria-label={uiT("moveStepUp")} title={uiT("moveStepUp")} onClick={() => onMoveProtocol(index, -1)} disabled={index === 0}>
                                                <ArrowUp size={16} />
                                            </Button>
                                            <Button size="sm" variant="outline-secondary" aria-label={uiT("moveStepDown")} title={uiT("moveStepDown")} onClick={() => onMoveProtocol(index, 1)} disabled={index === normalizedChain.length - 1}>
                                                <ArrowDown size={16} />
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => onRemoveProtocol(index)}>
                                                <Trash size={16} className="mr-2" /> {uiT("delete")}</Button>
                                        </div>
                                    )}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    );
                })}
            </Accordion>
        </section>
    );
};

const ProtocolEditor: FC<{
    value: NodeProtocol;
    index: number;
    editable: boolean;
    onChange: (value: NodeProtocol) => void;
}> = ({ value, editable, onChange }) => (
    <ProtocolConfigEditor value={normalizeProtocol(value)} editable={editable} onChange={onChange} />
);
