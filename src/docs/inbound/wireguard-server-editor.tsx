import { numberValue } from "@/common/number";
import { useTranslation } from 'react-i18next';
import { Button } from "@/component/v2/button";
import { SettingLabel } from "@/component/v2/setting-label";
import { SettingInputVertical } from "@/component/v2/forms";
import { InputList } from "@/component/v2/listeditor";
import { InboundProtocol } from "@/contract/inbound";
import { Plus, Trash } from "lucide-react";
import { FC } from "react";

export const WireguardServerEditor: FC<{
    value: Extract<InboundProtocol, { type: "wireguard" }>["wireguard"];
    onChange: (value: Extract<InboundProtocol, { type: "wireguard" }>["wireguard"]) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation("ui");
    const peers = value.peers ?? [];
    const patch = (fields: Partial<typeof value>) => onChange({ ...value, ...fields });
    const updatePeer = (index: number, fields: Partial<(typeof peers)[number]>) =>
        patch({ peers: peers.map((peer, i) => i === index ? { ...peer, ...fields } : peer) });

    return (
        <div className="grid gap-4">
            <p className="text-sm text-ui-muted">{uiT("wgNoSystemTun")}</p>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SettingInputVertical label={uiT("wgPrivateKey")} type="password" value={value.privateKey}
                    onChange={(privateKey) => patch({ privateKey })} />
                <SettingInputVertical label={uiT("wgListenPort")} type="number" min={1} max={65535}
                    value={String(value.listenPort)} onChange={(listenPort) => patch({ listenPort: numberValue(listenPort) })} />
                <SettingInputVertical label="MTU" type="number" min={576} max={65535}
                    value={String(value.mtu ?? 1420)} onChange={(mtu) => patch({ mtu: numberValue(mtu) })} />
            </div>
            <InputList title={uiT("wgServerAddresses")} data={value.addresses ?? []}
                onChange={(addresses) => patch({ addresses })} />
            <p className="text-xs text-ui-muted">{uiT("wgAddressesHint")}</p>
            <div className="flex items-center justify-between gap-3">
                <SettingLabel className="mb-0">{uiT("wgPeers")}</SettingLabel>
                <Button size="sm" onClick={() => patch({ peers: [...peers, { publicKey: "", preSharedKey: "", allowedIps: [] }] })}>
                    <Plus size={16} className="mr-1" />{uiT("add")}
                </Button>
            </div>
            {peers.map((peer, index) => (
                <div key={index} className="grid gap-4 rounded-ui-lg border border-ui-border p-4">
                    <div className="flex items-center justify-between">
                        <span className="font-semibold">{uiT("wgPeer")} #{index + 1}</span>
                        <Button size="icon" variant="outline-danger"
                            aria-label={`${uiT("delete")} ${uiT("wgPeer")} ${index + 1}`}
                            onClick={() => patch({ peers: peers.filter((_, i) => i !== index) })}>
                            <Trash size={16} />
                        </Button>
                    </div>
                    <SettingInputVertical label={uiT("wgPublicKey")} value={peer.publicKey}
                        onChange={(publicKey) => updatePeer(index, { publicKey })} />
                    <SettingInputVertical label={uiT("wgPresharedKey")} type="password" value={peer.preSharedKey ?? ""}
                        onChange={(preSharedKey) => updatePeer(index, { preSharedKey })} />
                    <InputList title={uiT("wgAllowedIps")} data={peer.allowedIps}
                        onChange={(allowedIps) => updatePeer(index, { allowedIps })} />
                </div>
            ))}
            <p className="text-xs text-ui-muted">{uiT("wgSecurityHint")}</p>
        </div>
    );
};
