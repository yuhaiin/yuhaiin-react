import { numberValue } from "@/common/number";
import { LANLinkInboundForm } from "@/component/lan-link-form";
import { useTranslation } from 'react-i18next';
import { Select, SettingInputVertical, SwitchCard } from "@/component/v2/forms";
import { confirmAction } from "@/component/v2/confirmation";
import { Tooltip } from "@/component/v2/tooltip";
import { InputList } from "@/component/v2/listeditor";
import { selectInboundProtocol, Inbound, InboundProtocol, normalizeInbound } from "@/contract/inbound";
import { FC, useId } from "react";
import { useTypeLabels } from "./editor-controls";
import { SSHServerEditor } from "./ssh-server-editor";
import { SSTPServerEditor } from "./sstp-server-editor";
import { TunEditor } from "./tun-editor";
import { WireguardServerEditor } from "./wireguard-server-editor";

const protocolTypes: InboundProtocol["type"][] = ["hysteria2", "masque", "http", "socks5", "yuubinsya", "mixed", "socks4a", "tproxy", "redir", "tun", "wireguard", "lan_link", "sstp", "ssh", "krunlet", "reverse_tcp", "none"];

export const ProtocolSection: FC<{
    inbound: Inbound;
    onChange: (value: Inbound) => void;
    protocols?: string[];
    platform?: string;
}> = ({ inbound, onChange, protocols, platform }) => {
    const { t: uiT } = useTranslation('ui');

    const labels = useTypeLabels();
    const available = protocolTypes.filter(type => !protocols || protocols.includes(type) || type === inbound.protocol.type);
    const help = labels.protocolHelp(inbound.protocol.type);

    return (
        <>
            <div className="grid gap-1.5">
                <Select
                    ariaLabel={uiT("protocol")}
                    value={inbound.protocol.type}
                    items={available.map(type => ({ value: type, label: labels.protocol(type) }))}
                    onValueChange={(value) => {
                        if (value === inbound.protocol.type) return;
                        void (async () => {
                            if (!await confirmAction(uiT("inboundEditor.protocolChangeConfirm", { name: labels.protocol(value) }))) return;
                            onChange(selectInboundProtocol(inbound, value as InboundProtocol["type"]));
                        })();
                    }}
                />
                {help && <p className="text-xs text-ui-muted">{help}</p>}
            </div>
            <ProtocolConfigEditor
                value={inbound.protocol}
                platform={platform}
                onChange={(protocol) => onChange(normalizeInbound({ ...inbound, protocol }))}
            />
        </>
    );
};

export const ProtocolConfigEditor: FC<{
    value: InboundProtocol;
    onChange: (value: InboundProtocol) => void;
    platform?: string;
}> = ({ value, onChange, platform }) => {
    const { t: uiT } = useTranslation('ui');
    const hoppingHelpID = useId();

    switch (value.type) {
        case "masque":
            return (
                <div className="grid gap-4">
                    <p className="text-sm text-ui-muted">{uiT("inboundEditor.masqueHelp")}</p>
                    <SettingInputVertical label={uiT("inboundEditor.connectIpPath")} value={value.masque.path ?? ""} onChange={(path) => onChange({ ...value, masque: { ...value.masque, path } })} placeholder="/.well-known/masque/ip/*/*/" />
                    <SettingInputVertical label={uiT("inboundEditor.bearerToken")} value={value.masque.authToken} onChange={(authToken) => onChange({ ...value, masque: { ...value.masque, authToken } })} />
                    <InputList title={uiT("inboundEditor.serverAddresses")} data={value.masque.serverAddresses} onChange={(serverAddresses) => onChange({ ...value, masque: { ...value.masque, serverAddresses } })} />
                    <InputList title={uiT("inboundEditor.clientAddresses")} data={value.masque.clientAddresses} onChange={(clientAddresses) => onChange({ ...value, masque: { ...value.masque, clientAddresses } })} />
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <SettingInputVertical label="MTU" type="number" min={1280} max={65535} step={1} value={String(value.masque.mtu ?? 1280)} onChange={(mtu) => onChange({ ...value, masque: { ...value.masque, mtu: numberValue(mtu) } })} />
                        <SettingInputVertical label={uiT("inboundEditor.maxSessions")} type="number" min={1} max={1024} step={1} value={String(value.masque.maxSessions ?? 64)} onChange={(maxSessions) => onChange({ ...value, masque: { ...value.masque, maxSessions: numberValue(maxSessions) } })} />
                    </div>
                </div>
            );
        case "hysteria2":
            return (
                <div className="grid gap-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <SettingInputVertical label={uiT("password")} value={value.hysteria2.auth} onChange={(auth) => onChange({ ...value, hysteria2: { ...value.hysteria2, auth } })} />
                        <SettingInputVertical label={uiT("salamanderPassword")} value={value.hysteria2.salamanderPassword ?? ""} onChange={(salamanderPassword) => onChange({ ...value, hysteria2: { ...value.hysteria2, salamanderPassword } })} />
                        <SettingInputVertical label={uiT("uploadBandwidthBytes")} type="number" min={0} step={1} value={String(value.hysteria2.uploadBps ?? 0)} onChange={(uploadBps) => onChange({ ...value, hysteria2: { ...value.hysteria2, uploadBps: numberValue(uploadBps) } })} />
                        <SettingInputVertical label={uiT("downloadBandwidthBytes")} type="number" min={0} step={1} value={String(value.hysteria2.downloadBps ?? 0)} onChange={(downloadBps) => onChange({ ...value, hysteria2: { ...value.hysteria2, downloadBps: numberValue(downloadBps) } })} />
                    </div>
                    <p className="text-sm text-ui-muted">{uiT("hysteria2BandwidthHelp")}</p>
                    <SettingInputVertical label={<span className="inline-flex items-center gap-1">
                        {uiT("hopPorts")}
                        <Tooltip id={hoppingHelpID} openOnClick content={uiT("hysteria2HopServerHelp")}>
                            <button type="button" aria-label={uiT("hopPortsHelp")} aria-describedby={hoppingHelpID}
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full cursor-help focus-visible:outline-2 focus-visible:outline-ui-focus"
                                onClick={(e) => { e.preventDefault(); e.currentTarget.focus(); }}>
                                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ui-danger" />
                            </button>
                        </Tooltip>
                    </span>} placeholder="20000-50000" value={value.hysteria2.hopPorts ?? ""} onChange={(hopPorts) => onChange({ ...value, hysteria2: { ...value.hysteria2, hopPorts } })} />
                    <SwitchCard label={uiT("ignoreClientBandwidth")} checked={value.hysteria2.ignoreClientBandwidth ?? false} onCheckedChange={(ignoreClientBandwidth) => onChange({ ...value, hysteria2: { ...value.hysteria2, ignoreClientBandwidth } })} />
                    <SwitchCard label={uiT("disableUdp")} checked={value.hysteria2.disableUdp ?? false} onCheckedChange={(disableUdp) => onChange({ ...value, hysteria2: { ...value.hysteria2, disableUdp } })} />
                </div>
            );
        case "http":
            return <AuthFields username={value.http.username} password={value.http.password} onChange={(patch) => onChange({ ...value, http: { ...value.http, ...patch } })} />;
        case "mixed":
            return <AuthFields username={value.mixed.username} password={value.mixed.password} onChange={(patch) => onChange({ ...value, mixed: { ...value.mixed, ...patch } })} />;
        case "socks5":
            return (
                <div className="grid gap-4">
                    <AuthFields username={value.socks5.username} password={value.socks5.password} onChange={(patch) => onChange({ ...value, socks5: { ...value.socks5, ...patch } })} />
                    <SwitchCard label={uiT("inboundEditor.allowUdp")} checked={value.socks5.udp} onCheckedChange={(udp) => onChange({ ...value, socks5: { ...value.socks5, udp } })} />
                </div>
            );
        case "yuubinsya":
            return (
                <div className="grid gap-4">
                    <SettingInputVertical label={uiT("password")} value={value.yuubinsya.password} onChange={(password) => onChange({ ...value, yuubinsya: { ...value.yuubinsya, password } })} />
                    <SwitchCard label={uiT("udpCoalesce")} checked={value.yuubinsya.udpCoalesce} onCheckedChange={(udpCoalesce) => onChange({ ...value, yuubinsya: { ...value.yuubinsya, udpCoalesce } })} />
                </div>
            );
        case "socks4a":
            return <SettingInputVertical label={uiT("username")} value={value.socks4a.username} onChange={(username) => onChange({ ...value, socks4a: { ...value.socks4a, username } })} />;
        case "krunlet":
            return <SettingInputVertical label={uiT("inboundEditor.unixSocket")} value={value.krunlet.socket} onChange={socket => onChange({ ...value, krunlet: { ...value.krunlet, socket } })} />;
        case "tproxy":
            return (
                <div className="grid gap-4">
                    <SettingInputVertical label={uiT("host")} value={value.tproxy.host} onChange={(host) => onChange({ ...value, tproxy: { ...value.tproxy, host } })} placeholder=":12345" />
                    <SwitchCard label={uiT("dnsHijacking")} checked={value.tproxy.dnsHijacking} onCheckedChange={(dnsHijacking) => onChange({ ...value, tproxy: { ...value.tproxy, dnsHijacking } })} />
                    <SwitchCard label={uiT("forceFakeip")} checked={value.tproxy.forceFakeIp} onCheckedChange={(forceFakeIp) => onChange({ ...value, tproxy: { ...value.tproxy, forceFakeIp } })} />
                </div>
            );
        case "redir":
            return <SettingInputVertical label={uiT("host")} value={value.redir.host} onChange={(host) => onChange({ ...value, redir: { ...value.redir, host } })} placeholder=":12345" />;
        case "ssh":
            return <SSHServerEditor value={value.ssh} onChange={(ssh) => onChange({ ...value, ssh })} />;
        case "sstp":
            return <SSTPServerEditor value={value.sstp} onChange={(sstp) => onChange({ ...value, sstp })} />;
        case "lan_link":
            return <LANLinkInboundForm value={value.lan_link} onChange={patch => onChange({ ...value, lan_link: { ...value.lan_link, ...patch } })} />;
        case "wireguard":
            return <WireguardServerEditor value={value.wireguard} onChange={(wireguard) => onChange({ ...value, wireguard })} />;
        case "tun":
            return <TunEditor value={value.tun} platform={platform} onChange={(tun) => onChange({ ...value, tun })} />;
        case "reverse_tcp":
            return <SettingInputVertical label={uiT("target")} value={value.reverse_tcp.target} onChange={(target) => onChange({ ...value, reverse_tcp: { ...value.reverse_tcp, target } })} placeholder="127.0.0.1:9000" />;
        case "none":
            return <div className="rounded-ui-lg border border-dashed border-ui-border p-4 text-sm text-ui-muted">{uiT("noProtocolConfiguration")}</div>;
    }
};

const AuthFields: FC<{
    username: string;
    password: string;
    onChange: (patch: { username?: string; password?: string }) => void;
}> = ({ username, password, onChange }) => {
    const { t: uiT } = useTranslation('ui');
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SettingInputVertical label={uiT("username")} value={username} onChange={(username) => onChange({ username })} />
            <SettingInputVertical label={uiT("password")} value={password} onChange={(password) => onChange({ password })} />
        </div>
    );
};
