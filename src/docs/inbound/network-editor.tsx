import { useTranslation } from 'react-i18next';
import { SettingInputVertical } from "@/component/v2/forms";
import { createDefaultNetwork, Inbound, InboundNetwork, normalizeInbound } from "@/contract/inbound";
import { FC } from "react";
import { ServerTLSConfigEditor } from "./certificate-editor";
import { useTypeLabels, Segmented } from "./editor-controls";

const networkTypes: InboundNetwork["type"][] = ["empty", "tcp_udp", "quic"];

export const NetworkSection: FC<{
    inbound: Inbound;
    onChange: (value: Inbound) => void;
}> = ({ inbound, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const labels = useTypeLabels();

    if (inbound.protocol.type === "wireguard") {
        return <p className="text-sm text-ui-muted">{uiT("wgNoSystemTun")}</p>;
    }

    if (inbound.protocol.type === "sstp" || inbound.protocol.type === "ssh") {
        return <NetworkEditor value={inbound.network} tcpOnly onChange={(network) => onChange(normalizeInbound({ ...inbound, network }))} />;
    }

    if (inbound.protocol.type === "hysteria2") {
        return <NetworkEditor value={inbound.network} udpOnly onChange={(network) => onChange(normalizeInbound({ ...inbound, network }))} />;
    }

    return (
        <>
            <Segmented
                label={uiT("networkType")}
                value={inbound.network.type}
                items={networkTypes.map(type => ({ value: type, label: labels.network(type) }))}
                onChange={(value) => {
                    // Keep the listen address when switching between TCP/UDP and QUIC.
                    const host = inbound.network.type === "tcp_udp" ? inbound.network.tcp_udp.host : inbound.network.type === "quic" ? inbound.network.quic.host : "";
                    const network = createDefaultNetwork(value as InboundNetwork["type"]);
                    if (host && network.type === "tcp_udp") network.tcp_udp.host = host;
                    if (host && network.type === "quic") network.quic.host = host;
                    onChange(normalizeInbound({ ...inbound, network }));
                }}
            />
            <NetworkEditor
                value={inbound.network}
                onChange={(network) => onChange(normalizeInbound({ ...inbound, network }))}
            />
        </>
    );
};

const NetworkEditor: FC<{
    value: InboundNetwork;
    udpOnly?: boolean;
    tcpOnly?: boolean;
    onChange: (value: InboundNetwork) => void;
}> = ({ value, udpOnly = false, tcpOnly = false, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    switch (value.type) {
        case "empty":
            return <div className="rounded-ui-lg border border-dashed border-ui-border p-4 text-sm text-ui-muted">{uiT("thisInboundDoesNotBindANetworkListener")}</div>;
        case "tcp_udp":
            return (
                <div className="grid gap-4">
                    <SettingInputVertical
                        label={uiT("listenHost")}
                        value={value.tcp_udp.host}
                        onChange={(host) => onChange({ ...value, tcp_udp: { ...value.tcp_udp, host } })}
                        placeholder=":9002"
                    />
                    {udpOnly || tcpOnly ? (
                        <div className="grid content-start gap-2">
                            <span className="text-sm font-medium text-ui-secondary">{uiT("inboundEditor.mode")}</span>
                            <p className="rounded-ui-sm border border-ui-border/70 px-3 py-2.5 text-sm text-ui-secondary">
                                {uiT(udpOnly ? "inboundEditor.udpOnlyFixed" : "inboundEditor.tcpOnlyFixed")}
                            </p>
                        </div>
                    ) : (
                        <div className="grid content-start gap-2">
                            <span className="text-sm font-medium text-ui-secondary">{uiT("inboundEditor.mode")}</span>
                            {/* "disabled" behaves exactly like "tcp_only" in the backend. */}
                            <Segmented
                                label={uiT("inboundEditor.mode")}
                                value={value.tcp_udp.udp === "disabled" ? "tcp_only" : value.tcp_udp.udp}
                                items={(["enabled", "tcp_only", "udp_only"] as const).map(mode => ({ value: mode, label: uiT(`inboundEditor.udpMode.${mode}`) }))}
                                onChange={(udp) => onChange({ ...value, tcp_udp: { ...value.tcp_udp, udp: udp as typeof value.tcp_udp.udp } })}
                            />
                        </div>
                    )}
                </div>
            );
        case "quic":
            return (
                <div className="grid gap-4">
                    <SettingInputVertical
                        label={uiT("listenHost")}
                        value={value.quic.host}
                        onChange={(host) => onChange({ ...value, quic: { ...value.quic, host } })}
                        placeholder=":9002"
                    />
                    <ServerTLSConfigEditor value={value.quic.tls} onChange={(tls) => onChange({ ...value, quic: { ...value.quic, tls } })} />
                </div>
            );
    }
};
