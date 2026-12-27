import { numberValue } from "@/common/number";
import { FormSection } from '@/component/v2/form-section';
import { useTranslation } from 'react-i18next';
import { SettingInputVertical } from "@/component/v2/forms";
import { InputList } from "@/component/v2/listeditor";
import { InboundProtocol } from "@/contract/inbound";
import { FC } from "react";
import { ServerTLSConfigEditor } from "./certificate-editor";

export const SSTPServerEditor: FC<{
    value: Extract<InboundProtocol, { type: "sstp" }>["sstp"];
    onChange: (value: Extract<InboundProtocol, { type: "sstp" }>["sstp"]) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation("ui");
    const patch = (fields: Partial<typeof value>) => onChange({ ...value, ...fields });
    return (
        <div className="grid gap-4">
            <p className="text-sm text-ui-muted">{uiT("sstpRootlessHelp")}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SettingInputVertical label={uiT("sstpServerAddress")} value={value.serverAddress}
                    onChange={(serverAddress) => patch({ serverAddress })} placeholder="10.90.0.1" />
                <SettingInputVertical label={uiT("sstpDNS")} value={value.dns ?? ""}
                    onChange={(dns) => patch({ dns })} placeholder="1.1.1.1" />
                <SettingInputVertical label="MTU" type="number" min={576} max={4000} step={1}
                    value={String(value.mtu ?? 1400)} onChange={(mtu) => patch({ mtu: numberValue(mtu) })} />
                <SettingInputVertical label={uiT("sstpMaxSessions")} type="number" min={1} max={1024} step={1}
                    value={String(value.maxSessions ?? value.clientAddresses.length)}
                    onChange={(maxSessions) => patch({ maxSessions: numberValue(maxSessions) })} />
            </div>
            <InputList title={uiT("sstpClientAddresses")} data={value.clientAddresses}
                onChange={(clientAddresses) => patch({ clientAddresses })} />
            <p className="text-xs text-ui-muted">{uiT("sstpAddressHint")}</p>
            <FormSection title={uiT("sstpTLSCertificate")}>
                <ServerTLSConfigEditor value={value.tls} showNextProtos={false} onChange={(tls) => patch({ tls })} />
            </FormSection>
            <p className="text-xs text-ui-muted">{uiT("sstpCredentialsHelp")}</p>
        </div>
    );
};
