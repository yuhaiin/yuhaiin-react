import { FormSection } from '@/component/v2/form-section';
import { useTranslation } from 'react-i18next';
import { SettingInputVertical, SwitchCard } from "@/component/v2/forms";
import { Inbound, normalizeInbound } from "@/contract/inbound";
import { FC } from "react";
import { UserAuthentication } from "./authentication";
import { SecretValues } from "@/component/secret-values";
import { getInboundSecrets } from "@/api/inbounds";
import { NetworkSection } from "./network-editor";
import { ProtocolSection } from "./protocol-editor";
import { TransportSection } from "./transport-editor";

export const InboundEditor: FC<{
    inbound: Inbound;
    onChange: (value: Inbound) => void;
    protocols?: string[];
    platform?: string;
}> = ({ inbound, onChange, protocols, platform }) => {
    const { t: uiT } = useTranslation('ui');

    return (
        <SecretValues key={inbound.id} value={inbound} load={inbound.id ? signal => getInboundSecrets(inbound.id, signal) : undefined}><div className="grid min-w-0 gap-5 [--field-margin:0px]">
            <SwitchCard
                label={uiT("enabled")}
                checked={inbound.enabled}
                onCheckedChange={(enabled) => onChange(normalizeInbound({ ...inbound, enabled }))}
            />
            <SettingInputVertical
                label={uiT("name")}
                value={inbound.name}
                onChange={(name) => onChange(normalizeInbound({ ...inbound, name }))}
            />

            {/* The protocol decides which listeners and transports apply, so it comes first. */}
            <FormSection title={uiT("protocol")}>
                <ProtocolSection inbound={inbound} onChange={onChange} protocols={protocols} platform={platform} />
            </FormSection>

            {inbound.protocol.type !== "lan_link" && <FormSection title={uiT("inboundEditor.listener")}>
                <NetworkSection inbound={inbound} onChange={onChange} />
            </FormSection>}

            <TransportSection inbound={inbound} onChange={onChange} />

            <UserAuthentication inbound={inbound} onChange={onChange} />
        </div></SecretValues>
    );
};
