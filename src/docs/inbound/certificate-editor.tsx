import { base64ToBytes, bytesToBase64 } from "@/common/base64";
import { useTranslation } from 'react-i18next';
import { Button } from "@/component/v2/button";
import { SettingLabel } from "@/component/v2/setting-label";
import { SettingInputVertical } from "@/component/v2/forms";
import { Textarea } from "@/component/v2/input";
import { InputList } from "@/component/v2/listeditor";
import { Certificate, ServerTLSConfig } from "@/contract/inbound";
import { Plus, Trash } from "lucide-react";
import { FC } from "react";

function defaultCertificate(): Certificate {
    return { certBase64: "", keyBase64: "", certFile: "", keyFile: "" };
}

function defaultServerTLS(): ServerTLSConfig {
    return { certificates: [], nextProtos: [], serverNameCertificate: {} };
}

const CertificateEditor: FC<{
    title: string;
    value: Certificate;
    onChange: (value: Certificate) => void;
    onRemove?: () => void;
}> = ({ title, value, onChange, onRemove }) => {
    const { t: uiT } = useTranslation('ui');

    const patch = (patchValue: Partial<Certificate>) => onChange({ ...value, ...patchValue });
    return (
        <div className="rounded-ui-lg border border-ui-border bg-ui-surface-muted p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
                <div className="font-semibold">{title}</div>
                {onRemove && <Button size="icon" variant="outline-danger" onClick={onRemove} aria-label={uiT("removeCertificate")}><Trash size={16} /></Button>}
            </div>
            <div className="grid gap-4">
                <BytesTextarea
                    label={uiT("certificatePem")}
                    valueBase64={value.certBase64}
                    onChangeBase64={(certBase64) => patch({ certBase64 })}
                />
                <BytesTextarea secret
                    label={uiT("privateKeyPem")}
                    valueBase64={value.keyBase64}
                    onChangeBase64={(keyBase64) => patch({ keyBase64 })}
                />
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <SettingInputVertical label={uiT("certFile")} value={value.certFile} onChange={(certFile) => patch({ certFile })} />
                <SettingInputVertical secret label={uiT("keyFile")} value={value.keyFile} onChange={(keyFile) => patch({ keyFile })} />
            </div>
        </div>
    );
};

export const BytesTextarea: FC<{
    label: string;
    valueBase64: string | undefined;
    secret?: boolean;
    onChangeBase64: (value: string) => void;
    rows?: number;
    readOnly?: boolean;
}> = ({ label, valueBase64, onChangeBase64, rows = 4, readOnly, secret }) => {
    const text = new TextDecoder().decode(base64ToBytes(valueBase64));
    return (
        <div>
            <SettingLabel className="mb-2 block">{label}</SettingLabel>
            <Textarea code secret={secret}
                value={text}
                readOnly={readOnly}
                onChange={(event) => onChangeBase64(bytesToBase64(new TextEncoder().encode(event.target.value)))}
                rows={rows}
            />
        </div>
    );
};

const CertificateListEditor: FC<{
    value: Certificate[];
    onChange: (value: Certificate[]) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const items = Array.isArray(value) ? value : [];
    return (
        <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
                <SettingLabel className="mb-0">{uiT("certificates")}</SettingLabel>
                <Button size="sm" onClick={() => onChange([...items, defaultCertificate()])}><Plus size={16} className="mr-1" />{uiT("add")}</Button>
            </div>
            {items.length === 0 ? (
                <div className="rounded-ui-lg border border-dashed border-ui-border p-4 text-sm text-ui-muted">{uiT("noCertificateEntries")}</div>
            ) : items.map((item, index) => (
                <CertificateEditor
                    key={index}
                    title={`Certificate #${index + 1}`}
                    value={item}
                    onChange={(next) => onChange(items.map((current, currentIndex) => currentIndex === index ? next : current))}
                    onRemove={() => onChange(items.filter((_, currentIndex) => currentIndex !== index))}
                />
            ))}
        </div>
    );
};

const NamedCertificateEditor: FC<{
    value?: Record<string, Certificate>;
    onChange: (value?: Record<string, Certificate>) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const entries = Object.entries(value ?? {});
    const update = (index: number, name: string, cert: Certificate) => {
        const nextEntries = [...entries];
        nextEntries[index] = [name, cert];
        const next = Object.fromEntries(nextEntries.filter(([key]) => key.trim() !== ""));
        onChange(Object.keys(next).length === 0 ? undefined : next);
    };
    return (
        <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
                <SettingLabel className="mb-0">{uiT("serverNameCertificates")}</SettingLabel>
                <Button size="sm" onClick={() => onChange({ ...value, "": defaultCertificate() })}><Plus size={16} className="mr-1" />{uiT("add")}</Button>
            </div>
            {entries.length === 0 ? (
                <div className="rounded-ui-lg border border-dashed border-ui-border p-4 text-sm text-ui-muted">{uiT("noServerNameSpecificCertificates")}</div>
            ) : entries.map(([name, cert], index) => (
                <div key={`${name}-${index}`} className="rounded-ui-lg border border-ui-border bg-ui-surface-muted p-3">
                    <div className="mb-3 flex items-end gap-3">
                        <div className="grow">
                            <SettingInputVertical label={uiT("serverName")} value={name} onChange={(nextName) => update(index, nextName, cert)} className="!mb-0" />
                        </div>
                        <Button size="icon" variant="outline-danger" onClick={() => {
                            const next = Object.fromEntries(entries.filter((_, currentIndex) => currentIndex !== index));
                            onChange(Object.keys(next).length === 0 ? undefined : next);
                        }} aria-label={uiT("removeNamedCertificate")}><Trash size={16} /></Button>
                    </div>
                    <CertificateEditor title={uiT("certificate")} value={cert} onChange={(nextCert) => update(index, name, nextCert)} />
                </div>
            ))}
        </div>
    );
};

export const ServerTLSConfigEditor: FC<{
    value?: ServerTLSConfig;
    showNextProtos?: boolean;
    onChange: (value: ServerTLSConfig) => void;
}> = ({ value, showNextProtos = true, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const current = value ?? defaultServerTLS();
    const patch = (patchValue: Partial<ServerTLSConfig>) => onChange({ ...current, ...patchValue });
    return (
        <div className="grid gap-4">
            {showNextProtos && <InputList title={uiT("nextProtos")} data={current.nextProtos ?? []} onChange={(nextProtos) => patch({ nextProtos })} />}
            <CertificateListEditor value={current.certificates ?? []} onChange={(certificates) => patch({ certificates })} />
            <NamedCertificateEditor value={current.serverNameCertificate} onChange={(serverNameCertificate) => patch({ serverNameCertificate })} />
        </div>
    );
};
