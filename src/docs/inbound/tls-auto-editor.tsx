import { FormSection } from '@/component/v2/form-section';
import { useTranslation } from 'react-i18next';
import { Button } from "@/component/v2/button";
import { SettingInputVertical, SettingSelectVertical, SwitchCard } from "@/component/v2/forms";
import { TLSAutoTransport } from "@/contract/inbound";
import { Plus, Trash } from "lucide-react";
import { FC, useState } from "react";
import { BytesTextarea } from "./certificate-editor";

export const ECHConfigEditor: FC<{
    value?: TLSAutoTransport["ech"];
    onChange: (value?: TLSAutoTransport["ech"]) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const current = value ?? { enabled: false, configBase64: "", privateKeyBase64: "", outerSni: "" };
    const patch = (patchValue: Partial<NonNullable<TLSAutoTransport["ech"]>>) => onChange({ ...current, ...patchValue });
    return (
        <div className="grid gap-4">
            <SwitchCard label={uiT("echEnabled")} checked={current.enabled} onCheckedChange={(enabled) => patch({ enabled })} />
            {current.enabled && (
                <>
                    <SettingInputVertical label={uiT("echOuterSni")} value={current.outerSni} onChange={(outerSni) => patch({ outerSni })} />
                    <SwitchCard label={uiT("echPQ")} checked={Boolean(current.pq)} onCheckedChange={(pq) => patch({ pq })} />
                </>
            )}
            <SettingInputVertical label={uiT("echConfig")} value={current.configBase64} readOnly onChange={() => { }} />
            <SettingInputVertical label={uiT("echKey")} value={current.privateKeyBase64} readOnly onChange={() => { }} />
        </div>
    );
};

const caAlgorithmOptions = [
    { value: "ecdsa", label: "ECDSA (P-256)" },
    { value: "ed25519", label: "Ed25519" },
    { value: "rsa", label: "RSA (2048)" },
    { value: "mldsa44", label: "ML-DSA-44 (PQ)" },
    { value: "mldsa65", label: "ML-DSA-65 (PQ)" },
    { value: "mldsa87", label: "ML-DSA-87 (PQ)" },
] as const;

export const TLSAutoCAEditor: FC<{
    value: TLSAutoTransport;
    onChange: (value: TLSAutoTransport) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation('ui');
    const [newAlgorithm, setNewAlgorithm] = useState<string>("mldsa65");
    const cas = Array.isArray(value.cas) ? value.cas : [];
    const hasPrimary = Boolean(value.caCertBase64 || value.caKeyBase64);

    const addAdditionalCA = () => {
        const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `ca-${Date.now()}-${cas.length}`;
        onChange({
            ...value,
            cas: [...cas, { id, algorithm: newAlgorithm, caCertBase64: "", caKeyBase64: "" }],
        });
    };

    const removeAdditionalCA = (index: number) => {
        onChange({
            ...value,
            cas: cas.filter((_, current) => current !== index),
        });
    };

    const removePrimaryCA = () => {
        onChange({
            ...value,
            caCertBase64: "",
            caKeyBase64: "",
            caAlgorithm: "",
        });
    };

    return (
        <div className="grid gap-4">
            <FormSection title={uiT("primaryCa")}>
                {!hasPrimary && cas.length === 0 ? (
                    <div className="grid gap-3">
                        <SettingSelectVertical
                            label={uiT("caAlgorithm")}
                            value={value.caAlgorithm || "ecdsa"}
                            values={caAlgorithmOptions.map((item): [string, string] => [item.label, item.value])}
                            onChange={(caAlgorithm) => onChange({ ...value, caAlgorithm })}
                        />
                        <p className="text-xs text-ui-muted">{uiT("caPendingGenerate")}</p>
                    </div>
                ) : hasPrimary ? (
                    <div className="grid gap-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-ui-muted">
                                {uiT("caAlgorithm")}: {(value.caAlgorithm || "ecdsa").toUpperCase()}
                            </span>
                            {cas.length > 0 && (
                                <Button type="button" variant="ghost" size="sm" onClick={removePrimaryCA}>
                                    <Trash className="mr-1 h-3.5 w-3.5" />
                                    {uiT("removeCa")}
                                </Button>
                            )}
                        </div>
                        <BytesTextarea
                            label={uiT("caCert")}
                            valueBase64={value.caCertBase64}
                            onChangeBase64={(caCertBase64) => onChange({ ...value, caCertBase64 })}
                            readOnly
                        />
                        <BytesTextarea secret
                            label={uiT("caKey")}
                            valueBase64={value.caKeyBase64}
                            onChangeBase64={(caKeyBase64) => onChange({ ...value, caKeyBase64 })}
                            readOnly
                        />
                    </div>
                ) : null}
            </FormSection>

            <FormSection title={uiT("additionalCas")}>
                <p className="text-xs text-ui-muted">{uiT("caMigrationHelp")}</p>
                <div className="flex flex-wrap items-end gap-3">
                    <div className="flex-1 min-w-[200px]">
                        <SettingSelectVertical
                            label={uiT("caAlgorithm")}
                            value={newAlgorithm}
                            values={caAlgorithmOptions.map((item): [string, string] => [item.label, item.value])}
                            onChange={setNewAlgorithm}
                        />
                    </div>
                    <Button type="button" variant="outline-primary" onClick={addAdditionalCA}>
                        <Plus className="mr-1 h-4 w-4" />
                        {uiT("addCa")}
                    </Button>
                </div>

                {cas.map((entry, index) => (
                    <div key={entry.id || index} className="grid gap-3 rounded-ui-md border border-ui-border p-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-ui-heading">
                                #{index + 1} · {(entry.algorithm || "ecdsa").toUpperCase()}
                            </span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={!hasPrimary && cas.length <= 1}
                                onClick={() => removeAdditionalCA(index)}
                            >
                                <Trash className="mr-1 h-3.5 w-3.5" />
                                {uiT("removeCa")}
                            </Button>
                        </div>
                        {entry.caCertBase64 || entry.caKeyBase64 ? (
                            <>
                                <BytesTextarea
                                    label={uiT("caCert")}
                                    valueBase64={entry.caCertBase64 ?? ""}
                                    onChangeBase64={() => { }}
                                    readOnly
                                />
                                <BytesTextarea secret
                                    label={uiT("caKey")}
                                    valueBase64={entry.caKeyBase64 ?? ""}
                                    onChangeBase64={() => { }}
                                    readOnly
                                />
                            </>
                        ) : (
                            <p className="text-xs text-ui-muted">{uiT("caPendingGenerate")}</p>
                        )}
                    </div>
                ))}
            </FormSection>
        </div>
    );
};
