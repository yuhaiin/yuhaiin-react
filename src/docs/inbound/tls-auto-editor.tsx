import { FormSection } from '@/ui/form-section';
import { useTranslation } from 'react-i18next';
import { CertificateDetails } from "@/component/certificates";
import { Button } from "@/ui/button";
import { SettingInputVertical, SwitchCard } from "@/ui/forms";
import { TLSAutoTransport } from "@/contract/inbound";
import { RefreshCw } from "lucide-react";
import { FC } from "react";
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
                <SettingInputVertical label={uiT("echOuterSni")} value={current.outerSni} onChange={(outerSni) => patch({ outerSni })} />
            )}
            <SettingInputVertical label={uiT("echConfig")} value={current.configBase64} readOnly onChange={() => { }} />
            <SettingInputVertical label={uiT("echKey")} value={current.privateKeyBase64} readOnly onChange={() => { }} />
        </div>
    );
};

export const TLSAutoCAEditor: FC<{
    value: TLSAutoTransport;
    onChange: (value: TLSAutoTransport) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation('ui');
    const hasCA = Boolean(value.caCertBase64 || value.caKeyBase64);
    // Only an older Core returns additional CAs. It generates no new CA while it has one.
    const additional = (value as { cas?: { caCertBase64?: string }[] }).cas ?? [];
    return (
        <FormSection title={uiT("caCertificate")} description={hasCA || additional.length > 0 ? uiT("caReplaceHelp") : uiT("caPendingGenerate")} actions={hasCA && additional.length === 0 && (
            <Button type="button" variant="outline-danger" size="sm" onClick={() => onChange({ ...value, caCertBase64: "", caKeyBase64: "" })}>
                <RefreshCw className="mr-1 h-3.5 w-3.5" />{uiT("replaceCa")}
            </Button>
        )}>
            {hasCA && (
                <>
                    <CertificateDetails valueBase64={value.caCertBase64} />
                    <BytesTextarea label={uiT("caCert")} valueBase64={value.caCertBase64} onChangeBase64={() => { }} readOnly />
                    <BytesTextarea secret label={uiT("caKey")} valueBase64={value.caKeyBase64} onChangeBase64={() => { }} readOnly />
                </>
            )}
            {additional.map((ca, index) => <CertificateDetails key={index} valueBase64={ca.caCertBase64} />)}
        </FormSection>
    );
};
