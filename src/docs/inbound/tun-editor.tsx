import { numberValue } from "@/common/number";
import { TCPSettingsEditor } from '@/component/tcp-settings';
import { FormSection } from '@/component/v2/form-section';
import { useTranslation } from 'react-i18next';
import { SettingInputVertical, SettingSelectVertical, SwitchCard } from "@/component/v2/forms";
import { InputList } from "@/component/v2/listeditor";
import { InboundProtocol } from "@/contract/inbound";
import { Info } from "lucide-react";
import { FC } from "react";

export const TunEditor: FC<{
    value: Extract<InboundProtocol, { type: "tun" }>["tun"];
    onChange: (value: Extract<InboundProtocol, { type: "tun" }>["tun"]) => void;
    platform?: string;
}> = ({ value, onChange, platform }) => {
    const { t: uiT } = useTranslation('ui');
    const patch = (patchValue: Partial<typeof value>) => onChange({
        ...value, ...patchValue, stack: "lightweight", driver: "channel",
    });
    const patchDarwin = (fields: Partial<NonNullable<typeof value.darwin>>) => patch({
        darwin: { experimentalBatch: false, batchSize: 32, pendingPackets: 32, ...value.darwin, ...fields },
    });
    return (
        <div className="grid min-w-0 gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SettingInputVertical label={uiT("name")} value={value.name} onChange={(name) => patch({ name })} />
                <SettingInputVertical label="MTU" type="number" min={576} max={65535} step={1} value={String(value.mtu)} onChange={(mtu) => patch({ mtu: numberValue(mtu) })} />
                <SettingInputVertical label={uiT("portalIpv4")} value={value.portal} onChange={(portal) => patch({ portal })} />
                <SettingInputVertical label={uiT("portalIpv6")} value={value.portalV6} onChange={(portalV6) => patch({ portalV6 })} />
            </div>
            <p role="note" className="flex gap-2 rounded-ui-md bg-ui-info-soft p-3 text-sm leading-relaxed text-ui-fg">
                <Info size={16} className="mt-0.5 shrink-0 text-ui-info" aria-hidden="true" />
                <span>{uiT("tunSystemNetworkHint")} <a href="#/docs/system-network" className="text-ui-primary underline">{uiT("tunSystemNetworkLink")}</a></span>
            </p>
            <div className="grid gap-3 rounded-ui-lg border border-ui-border p-4">
                <TCPSettingsEditor defaultCongestion="cubic"
                    value={{ congestionControl: value.congestionControl, lossRecovery: value.lossRecovery }}
                    onChange={(settings) => patch(settings)} />
                <SettingSelectVertical
                    label={uiT("tunOutputScheduler")}
                    value={value.outputScheduler || "fifo"}
                    values={[[uiT("tunOutputSchedulerFIFO"), "fifo"], [uiT("tunOutputSchedulerFair"), "fq_codel"]]}
                    onChange={(outputScheduler) => patch({ outputScheduler })}
                />
                <p className="text-xs text-ui-muted">{uiT("tunOutputSchedulerHint")}</p>
            </div>
            <SwitchCard label={uiT("forceFakeip")} checked={value.forceFakeIp} onCheckedChange={(forceFakeIp) => patch({ forceFakeIp })} />
            <SwitchCard label={uiT("skipMulticast")} checked={value.skipMulticast} onCheckedChange={(skipMulticast) => patch({ skipMulticast })} />
            <SwitchCard label={uiT("autoFakeIpRoute")} description={uiT("autoFakeIpRouteDescription")} checked={value.autoFakeIpRoute ?? false} onCheckedChange={(autoFakeIpRoute) => patch({ autoFakeIpRoute })} />
            {platform === "darwin" && <FormSection title="macOS">
                <SwitchCard label={uiT("tunDarwinBatch")} description={uiT("tunDarwinBatchDescription")}
                    checked={value.darwin?.experimentalBatch ?? false}
                    onCheckedChange={(experimentalBatch) => patchDarwin({ experimentalBatch })} />
                {value.darwin?.experimentalBatch && <>
                    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                        <SettingSelectVertical label={uiT("tunDarwinBatchSize")} value={String(value.darwin.batchSize || 32)} values={["1", "16", "32", "64", "128"]}
                            onChange={(batchSize) => patchDarwin({ batchSize: Number(batchSize) })} />
                        <SettingSelectVertical label={uiT("tunDarwinPendingPackets")} value={String(value.darwin.pendingPackets || value.darwin.batchSize || 32)} values={["1", "16", "32", "64", "128"]}
                            onChange={(pendingPackets) => patchDarwin({ pendingPackets: Number(pendingPackets) })} />
                    </div>
                    <p className="text-xs text-ui-muted">{uiT("tunDarwinPendingHint")}</p>
                </>}
            </FormSection>}
            <InputList secret executable title={uiT("postUp")} data={value.postUp} onChange={(postUp) => patch({ postUp })} />
            <InputList secret executable title={uiT("postDown")} data={value.postDown} onChange={(postDown) => patch({ postDown })} />
        </div>
    );
};
