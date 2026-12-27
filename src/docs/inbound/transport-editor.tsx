import { FormSection } from '@/component/v2/form-section';
import { useTranslation } from 'react-i18next';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/component/v2/accordion";
import { Button } from "@/component/v2/button";
import { SettingInputVertical, SwitchCard } from "@/component/v2/forms";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/component/v2/dropdown";
import { Textarea } from "@/component/v2/input";
import { InputList } from "@/component/v2/listeditor";
import { createDefaultTransport, Inbound, InboundTransport, normalizeInbound } from "@/contract/inbound";
import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash } from "lucide-react";
import { FC } from "react";
import { ServerTLSConfigEditor } from "./certificate-editor";
import { useTypeLabels, Segmented } from "./editor-controls";
import { ECHConfigEditor, TLSAutoCAEditor } from "./tls-auto-editor";

const transportTypes: InboundTransport["type"][] = ["normal", "tls", "mux", "http2", "websocket", "reality", "tls_auto", "http_mock", "aead", "proxy"];

const TransportEditor: FC<{
    value: InboundTransport;
    onChange: (value: InboundTransport) => void;
}> = ({ value, onChange }) => (
    <div className="p-1">
        <TransportConfigEditor value={value} onChange={onChange} />
    </div>
);

export const TransportSection: FC<{
    inbound: Inbound;
    onChange: (value: Inbound) => void;
}> = ({ inbound, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const labels = useTypeLabels();
    const transports = Array.isArray(inbound.transports) ? inbound.transports : [];

    const changeTransport = (index: number, value: InboundTransport) => {
        const next = [...transports];
        next[index] = value;
        onChange(normalizeInbound({ ...inbound, transports: next }));
    };

    const moveTransport = (index: number, direction: -1 | 1) => {
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= transports.length) return;
        const next = [...transports];
        [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
        onChange(normalizeInbound({ ...inbound, transports: next }));
    };

    const removeTransport = (index: number) => {
        onChange(normalizeInbound({ ...inbound, transports: transports.filter((_, current) => current !== index) }));
    };

    const title = uiT("transport");
    const fixed = (message: string) => <FormSection title={title}><p className="text-sm text-ui-muted">{message}</p></FormSection>;
    if (inbound.protocol.type === "lan_link") return null;
    if (inbound.protocol.type === "ssh") return fixed(uiT("sshNoExtraTransports"));
    if (inbound.protocol.type === "sstp") return fixed(uiT("sstpNoExtraTransports"));
    if (inbound.protocol.type === "wireguard") return fixed(uiT("wgNoExtraTransports"));
    if (inbound.protocol.type === "hysteria2") return <FormSection title={title}><HysteriaTLSSection inbound={inbound} onChange={onChange} /></FormSection>;

    const add = (type: InboundTransport["type"]) => onChange(normalizeInbound({ ...inbound, transports: [...transports, createDefaultTransport(type)] }));
    return (
        <FormSection title={title} description={uiT("inboundEditor.transportHelp")}
            actions={<Dropdown>
                <DropdownTrigger asChild>
                    <Button size="sm" variant="outline-secondary" className="gap-1.5"><Plus size={15} />{uiT("inboundEditor.addTransport")}</Button>
                </DropdownTrigger>
                <DropdownContent align="end" className="w-auto min-w-[200px]">
                    {transportTypes.map(type => <DropdownItem key={type} onSelect={() => add(type)}>{labels.transport(type)}</DropdownItem>)}
                </DropdownContent>
            </Dropdown>}>
            {transports.length === 0 ? (
                <p className="text-sm text-ui-muted">{uiT("inboundEditor.noTransports")}</p>
            ) : (
                <>
                    <p aria-label={uiT("inboundEditor.transportOrder")} className="flex flex-wrap items-center gap-1 text-xs text-ui-muted">
                        <span>{uiT("inboundEditor.client")}</span>
                        {transports.map((transport, index) => <span key={index} className="inline-flex items-center gap-1">
                            <ChevronRight size={12} aria-hidden="true" />
                            <span className="rounded-full border border-ui-border px-2 py-0.5 font-medium text-ui-secondary">{labels.transport(transport.type)}</span>
                        </span>)}
                        <ChevronRight size={12} aria-hidden="true" />
                        <span>{labels.protocol(inbound.protocol.type)}</span>
                    </p>
                    <Accordion type="multiple" defaultValue={["transport-0"]}>
                        {transports.map((transport, index) => (
                            <AccordionItem value={`transport-${index}`} key={`${index}-${transport.type}`}>
                                <AccordionTrigger>
                                    <span className="flex min-w-0 items-center gap-3">
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-ui-border text-xs font-medium tabular-nums text-ui-secondary">
                                            {index + 1}
                                        </span>
                                        <span className="truncate font-medium">{labels.transport(transport.type)}</span>
                                    </span>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <TransportEditor value={transport} onChange={(value) => changeTransport(index, value)} />
                                    <div className="mt-4 flex justify-end gap-2 border-t border-ui-border pt-4">
                                        <Button size="sm" variant="outline-secondary" aria-label={uiT("inboundEditor.moveUp")} title={uiT("inboundEditor.moveUp")} onClick={() => moveTransport(index, -1)} disabled={index === 0}>
                                            <ArrowUp size={16} />
                                        </Button>
                                        <Button size="sm" variant="outline-secondary" aria-label={uiT("inboundEditor.moveDown")} title={uiT("inboundEditor.moveDown")} onClick={() => moveTransport(index, 1)} disabled={index === transports.length - 1}>
                                            <ArrowDown size={16} />
                                        </Button>
                                        <Button variant="outline-danger" size="sm" onClick={() => removeTransport(index)}>
                                            <Trash className="mr-1" size={16} /> {uiT("delete")}</Button>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </>
            )}
        </FormSection>
    );
};

const HysteriaTLSSection: FC<{
    inbound: Inbound;
    onChange: (value: Inbound) => void;
}> = ({ inbound, onChange }) => {
    const { t: uiT } = useTranslation('ui');
    const certificate = inbound.transports.find(item => item.type === "tls" || item.type === "tls_auto");
    const labels = useTypeLabels();
    // Nothing is selected until a certificate source is chosen.
    const selected = certificate?.type ?? "";
    return (
        <div className="grid gap-4">
            <p className="text-sm text-ui-muted">{uiT("hysteria2ServerHelp")}</p>
            <Segmented label={uiT("type")} value={selected} items={(["tls_auto", "tls"] as const).map(type => ({ value: type, label: labels.transport(type) }))}
                onChange={(type) => onChange(normalizeInbound({ ...inbound, transports: [createDefaultTransport(type as "tls" | "tls_auto")] }))} />
            {certificate && <TransportConfigEditor value={certificate} showNextProtos={false}
                onChange={(value) => onChange(normalizeInbound({ ...inbound, transports: [value] }))} />}
        </div>
    );
};

const TransportConfigEditor: FC<{
    value: InboundTransport;
    showNextProtos?: boolean;
    onChange: (value: InboundTransport) => void;
}> = ({ value, showNextProtos = true, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    switch (value.type) {
        case "normal":
        case "mux":
        case "http2":
        case "websocket":
        case "proxy":
            return <div className="rounded-ui-lg border border-dashed border-ui-border p-4 text-sm text-ui-muted">{uiT("noExtraTransportConfiguration")}</div>;
        case "tls":
            return (
                <ServerTLSConfigEditor value={value.tls.tls} showNextProtos={showNextProtos} onChange={(tls) => onChange({ ...value, tls: { tls } })} />
            );
        case "reality":
            return (
                <div className="grid gap-4">
                    <InputList secret title={uiT("shortIds")} data={value.reality.shortIds} onChange={(shortIds) => onChange({ ...value, reality: { ...value.reality, shortIds } })} />
                    <InputList title={uiT("serverNames")} data={value.reality.serverNames} onChange={(serverNames) => onChange({ ...value, reality: { ...value.reality, serverNames } })} />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <SettingInputVertical label={uiT("destination")} value={value.reality.dest} onChange={(dest) => onChange({ ...value, reality: { ...value.reality, dest } })} />
                        <SettingInputVertical secret label={uiT("privateKey")} value={value.reality.privateKey} onChange={(privateKey) => onChange({ ...value, reality: { ...value.reality, privateKey } })} />
                        <SettingInputVertical label={uiT("publicKey")} value={value.reality.publicKey} onChange={(publicKey) => onChange({ ...value, reality: { ...value.reality, publicKey } })} />
                        <SettingInputVertical label={uiT("mldsa65Seed")} value={value.reality.mldsa65Seed} onChange={(mldsa65Seed) => onChange({ ...value, reality: { ...value.reality, mldsa65Seed } })} />
                    </div>
                    <SwitchCard label={uiT("debug")} checked={value.reality.debug} onCheckedChange={(debug) => onChange({ ...value, reality: { ...value.reality, debug } })} />
                </div>
            );
        case "tls_auto":
            return (
                <div className="grid gap-4">
                    {showNextProtos && <InputList title={uiT("nextProtos")} data={value.tls_auto.nextProtos} onChange={(nextProtos) => onChange({ ...value, tls_auto: { ...value.tls_auto, nextProtos } })} />}
                    <InputList title={uiT("serverNames")} data={value.tls_auto.serverNames} onChange={(serverNames) => onChange({ ...value, tls_auto: { ...value.tls_auto, serverNames } })} />
                    <Segmented
                        label={uiT("pqMode")}
                        value={value.tls_auto.pqMode === "require" ? "require" : "prefer"}
                        items={[
                            { value: "prefer", label: uiT("pqModePrefer") },
                            { value: "require", label: uiT("pqModeRequire") },
                        ]}
                        onChange={(pqMode) => onChange({ ...value, tls_auto: { ...value.tls_auto, pqMode: pqMode === "require" ? "require" : "" } })}
                    />
                    <ECHConfigEditor value={value.tls_auto.ech} onChange={(ech) => onChange({ ...value, tls_auto: { ...value.tls_auto, ech } })} />
                    <TLSAutoCAEditor value={value.tls_auto} onChange={(tls_auto) => onChange({ ...value, tls_auto })} />
                </div>
            );
        case "http_mock":
            return <Textarea code className="min-h-[120px]" value={value.http_mock.dataBase64} onChange={(event) => onChange({ ...value, http_mock: { dataBase64: event.target.value } })} placeholder={uiT("base64MockResponseData")} />;
        case "aead":
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <SettingInputVertical label={uiT("password")} value={value.aead.password} onChange={(password) => onChange({ ...value, aead: { ...value.aead, password } })} />
                    <SettingInputVertical label={uiT("cryptoMethod")} value={value.aead.cryptoMethod} onChange={(cryptoMethod) => onChange({ ...value, aead: { ...value.aead, cryptoMethod } })} />
                </div>
            );
    }
};
