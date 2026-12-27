import { LANLinkRuntimeInfo } from "@/component/lan-link-form";
import { GlobalProtectRuntimeInfo } from "./globalprotect-forms";
import { L2TPRuntimeInfo } from "./l2tp-forms";
import { OpenVPNRuntimeInfo } from "./openvpn-forms";
import { SettingInputVertical, SettingSelectVertical, SwitchCard } from "@/component/v2/forms";
import type { Node, NodeIPVersion, NodeProtocol, NodeProtocolType } from "@/contract/node";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { SecretValues } from "@/component/secret-values";
import { getNodeSecrets } from "@/api/nodes";
import { NodeProtocolChain } from "./protocol-chain";
import { EditingNodeID } from "./protocol-form";

export const NodeEditor: FC<{
    value: Node;
    editable: boolean;
    groups: string[];
    onChange: (patch: Partial<Node>) => void;
    onProtocolChange: (index: number, protocol: NodeProtocol) => void;
    onMoveProtocol: (index: number, direction: -1 | 1) => void;
    onRemoveProtocol: (index: number) => void;
    onAddProtocol: (type: NodeProtocolType) => void;
}> = ({ value, editable, groups, onChange, onProtocolChange, onMoveProtocol, onRemoveProtocol, onAddProtocol }) => {
    const { t: uiT } = useTranslation('ui');
    const { t } = useTranslation('routing');
    return (
    <EditingNodeID.Provider value={value.id}><SecretValues key={value.id} value={value} load={value.id ? signal => getNodeSecrets(value.id, signal) : undefined}><div>
        {editable && (
            <div className="mb-4 grid grid-cols-1 gap-4 @xl:grid-cols-2">
                <SettingInputVertical label={uiT("name")} value={value.name} onChange={(name) => onChange({ name })} disabled={!editable} />
                <SettingInputVertical label={uiT("groupLabel")} value={value.group} reminds={groups.map(group => ({ label: group, value: group }))} showAllOnFocus onChange={(group) => onChange({ group })} disabled={!editable} />
                <div className="@xl:col-span-2">
                    <SwitchCard label={uiT("enabled")} checked={value.enabled} onCheckedChange={(enabled) => onChange({ enabled })} disabled={!editable} />
                </div>
                {value.chain.some((protocol) => autoConnectProtocols.some((type) => containsProtocol(protocol, type))) && <div className="@xl:col-span-2">
                    <SwitchCard label={uiT("nodeAutoConnect")} description={uiT("nodeAutoConnectHelp")} checked={value.autoConnect ?? false}
                        onCheckedChange={(autoConnect) => onChange({ autoConnect })} disabled={!editable} />
                </div>}
                <details className="@xl:col-span-2 rounded-ui-md border border-ui-border/70 px-4 py-3 [--field-margin:0px]"><summary className="cursor-pointer text-sm font-medium">{t("nodeAdvancedSettings")}</summary>
                <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs text-ui-muted">
                    <dt>{uiT("nodeProtocol.identity")}</dt><dd className="break-all font-mono">{value.id}</dd>
                    {value.origin && <><dt>{uiT("nodeProtocol.origin")}</dt><dd className="break-all">{value.origin}</dd></>}
                </dl>
                <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-4 @xl:grid-cols-2">
                    <div className="grid content-start gap-1.5">
                        <SettingSelectVertical
                            label={uiT("nodeIPVersion")}
                            value={value.ip_version ?? "auto"}
                            values={[
                                [uiT("nodeIPVersionAuto"), "auto"],
                                [uiT("nodeIPVersionIPv4"), "ipv4"],
                                [uiT("nodeIPVersionIPv6"), "ipv6"],
                            ]}
                            onChange={(ip_version) => onChange({ ip_version: ip_version as NodeIPVersion })}
                            disabled={!editable}
                        />
                        <p className="text-xs text-ui-muted">{uiT("nodeIPVersionHelp")}</p>
                    </div>
                    <div className="grid content-start gap-1.5">
                        <SettingInputVertical
                            label={uiT("nodeLatencyURL")}
                            value={value.latency?.url ?? ""}
                            placeholder="https://intranet.example.com/health"
                            onChange={(url) => onChange({ latency: { ...value.latency, url } })}
                            disabled={!editable}
                        />
                        <p className="text-xs text-ui-muted">{uiT("nodeLatencyURLHelp")}</p>
                    </div>
                    <div className="@xl:col-span-2">
                        <SwitchCard
                            label={uiT("nodeLatencyInsecureSkipVerify")}
                            description={uiT("nodeLatencyInsecureSkipVerifyHelp")}
                            checked={value.latency?.insecure_skip_verify ?? false}
                            onCheckedChange={(insecure_skip_verify) => onChange({ latency: { ...value.latency, insecure_skip_verify } })}
                            disabled={!editable}
                        />
                    </div>
                </div>
                </details>
            </div>
        )}

        <NodeProtocolChain
            chain={value.chain}
            editable={editable}
            onProtocolChange={onProtocolChange}
            onMoveProtocol={onMoveProtocol}
            onRemoveProtocol={onRemoveProtocol}
            onAddProtocol={onAddProtocol}
        />
        {value.id && value.chain.some((protocol) => containsProtocol(protocol, "lan_link")) && <LANLinkRuntimeInfo key={`lan-link-${value.id}`} nodeId={value.id} />}
        {value.chain.some((protocol) => containsProtocol(protocol, "globalprotect")) && <GlobalProtectRuntimeInfo key={`gp-${value.id}`} nodeId={value.id} />}
        {value.chain.some((protocol) => containsProtocol(protocol, "openvpn")) && <OpenVPNRuntimeInfo key={`ovpn-${value.id}`} nodeId={value.id} />}
        {(["l2tp", "l2tpv3"] as const).map((type) => value.chain.some((protocol) => containsProtocol(protocol, type)) && <L2TPRuntimeInfo key={`${type}-${value.id}`} nodeId={value.id} type={type} />)}
    </div></SecretValues></EditingNodeID.Provider>
);
};

/** Protocols that hold a session and can connect before any traffic. */
const autoConnectProtocols = ["lan_link", "wireguard", "tailscale"] as const;

function containsProtocol(protocol: NodeProtocol, type: "globalprotect" | "openvpn" | "l2tp" | "l2tpv3" | (typeof autoConnectProtocols)[number]): boolean {
    if (protocol.type === type) return true;
    if (protocol.type !== "network_split") return false;
    return [protocol.network_split.tcp, protocol.network_split.udp].some((child) => child ? containsProtocol(child, type) : false);
}
