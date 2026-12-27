import { keys } from '@/api/keys';
import { numberValue } from "@/common/number";
import { FormSection } from '@/component/v2/form-section';
import { timezoneOptions } from '@/common/timezones';
import { useTranslation } from 'react-i18next';
import { SettingInputVertical, SwitchCard } from "@/component/v2/forms";
import { Textarea } from "@/component/v2/input";
import { InputList } from "@/component/v2/listeditor";
import { InboundProtocol } from "@/contract/inbound";
import { FC, useMemo } from "react";
import { formatSSHIDRanges, SSHEnvironmentPanel, sshIDProblemKey, sshIDProblems } from "./ssh-environment";
import { SSHHostLoopbackEditor } from "./ssh-host-loopback";
import { getInboundCapabilities } from "@/api/inbounds";
import useSWR from "swr";
import { Segmented } from "./editor-controls";

export const SSHServerEditor: FC<{
    value: Extract<InboundProtocol, { type: "ssh" }>["ssh"];
    onChange: (value: Extract<InboundProtocol, { type: "ssh" }>["ssh"]) => void;
}> = ({ value, onChange }) => {
    const { t: uiT } = useTranslation("ui");
    const patch = (fields: Partial<typeof value>) => onChange({ ...value, ...fields });
    const timezoneChoices = useMemo(() => timezoneOptions(), []);
    // Shared with the inbound modal through the SWR cache.
    const { data: capabilities, isValidating, mutate: recheck } = useSWR(keys.inbounds.capabilities, getInboundCapabilities);
    const service = capabilities?.ssh;
    const environment = service?.environment;
    // Saved inbounds without a mode are rootless, as on the server.
    const rootless = (value.namespaceMode || "rootless") === "rootless";
    const setMode = (mode: string) => patch(mode === "rootful" && (!value.uid || !value.gid)
        ? { namespaceMode: mode, uid: value.uid || 65534, gid: value.gid || 65534 }
        : { namespaceMode: mode });
    // IDs are host IDs. With a detection result, name exactly the IDs this
    // server can map instead of describing the general rules.
    const usable = environment && environment.identity.uidRanges.length > 0 && !service?.root ? {
        uid: service!.serviceUID, gid: service!.serviceGID,
        uids: formatSSHIDRanges(environment.identity.uidRanges), gids: formatSSHIDRanges(environment.identity.gidRanges),
    } : undefined;
    const onlyOwn = usable && usable.uids === String(usable.uid) && usable.gids === String(usable.gid);
    const idRange = !service ? "" : rootless
        ? (service.root ? uiT("sshRootlessIDsAsRoot") : onlyOwn ? uiT("sshRootlessIDs", { uid: service.serviceUID, gid: service.serviceGID })
            : usable ? uiT("sshRootlessIDsDetected", usable) : uiT("sshRootlessIDs", { uid: service.serviceUID, gid: service.serviceGID }))
        : (service.root ? uiT("sshRootfulIDs") : uiT("sshRootfulNotRoot", { uid: service.serviceUID }));
    const problems = sshIDProblems(value, service);
    const problemFor = (field: string) => problems.find(p => p.field === field);
    const uidProblem = problemFor("uid");
    const gidProblem = problemFor("gid");
    const parentUIDProblem = problemFor("parentUID");
    const parentGIDProblem = problemFor("parentGID");
    // Empty means automatic; any number, including 0, is a manual override.
    const parentValue = (id?: number) => id === undefined ? "" : String(id);
    const parentPatch = (text: string) => text.trim() === "" ? undefined : numberValue(text);
    const showParent = rootless || value.parentNamespaceUID !== undefined || value.parentNamespaceGID !== undefined;
    return (
        <div className="grid gap-4">
            <p className="text-sm text-ui-muted">{uiT("sshSessionHelp")}</p>
            <FormSection title={uiT("sshNamespaceMode")}>
                <Segmented label={uiT("sshNamespaceMode")} value={rootless ? "rootless" : "rootful"} onChange={setMode}
                    items={[{ value: "rootless", label: uiT("sshModeRootless") }, { value: "rootful", label: uiT("sshModeRootful") }]} />
                {rootless ? <ul className="grid list-disc gap-1 pl-5 text-xs text-ui-muted" aria-label={uiT("sshModeRootless")}>
                    <li>{uiT("sshRootlessNormalUser")}</li>
                    <li>{uiT("sshRootlessHostNetwork")}</li>
                    <li>{uiT("sshRootlessUserNamespace")}</li>
                    <li>{uiT("sshRootlessTun")}</li>
                    <li>{uiT("sshRootlessKernel")}</li>
                    <li>{uiT("sshRootlessSupervisor")}</li>
                </ul> : <p className="text-xs text-ui-muted">{uiT("sshRootfulHelp")}</p>}
                {idRange && <p role="note" className={`text-xs ${!rootless && service && !service.root ? "text-ui-danger" : "text-ui-muted"}`}>{idRange}</p>}
                {rootless && <SSHEnvironmentPanel ssh={service} config={value} loading={isValidating} onRecheck={() => void recheck()} />}
            </FormSection>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SettingInputVertical label={uiT("sshLoginUsername")} value={value.username}
                    onChange={(username) => patch({ username })} placeholder="alice" />
                <SettingInputVertical label={uiT("sshShell")} value={value.shell ?? ""}
                    onChange={(shell) => patch({ shell })} placeholder={uiT("sshShellAuto")} />
                <div className="min-w-0">
                    <SettingInputVertical label={uiT("sshUID")} type="number" min={rootless ? 0 : 1} step={1}
                        value={rootless && !value.uid ? "" : String(value.uid)} aria-invalid={uidProblem ? true : undefined}
                        placeholder={rootless ? uiT("sshServiceAccountID", { id: service?.serviceUID ?? "" }) : undefined}
                        onChange={(uid) => patch({ uid: numberValue(uid) })} />
                    {uidProblem && <p role="alert" className="text-xs text-ui-danger">{uiT(sshIDProblemKey(uidProblem), uidProblem)}</p>}
                </div>
                <div className="min-w-0">
                    <SettingInputVertical label={uiT("sshGID")} type="number" min={rootless ? 0 : 1} step={1}
                        value={rootless && !value.gid ? "" : String(value.gid)} aria-invalid={gidProblem ? true : undefined}
                        placeholder={rootless ? uiT("sshServiceAccountID", { id: service?.serviceGID ?? "" }) : undefined}
                        onChange={(gid) => patch({ gid: numberValue(gid) })} />
                    {gidProblem && <p role="alert" className="text-xs text-ui-danger">{uiT(sshIDProblemKey(gidProblem), gidProblem)}</p>}
                </div>
                <SettingInputVertical label="MTU" type="number" min={1280} max={9000} step={1}
                    value={String(value.mtu ?? 1500)} onChange={(mtu) => patch({ mtu: numberValue(mtu) })} />
                <SettingInputVertical label={uiT("sshMaxSessions")} type="number" min={1} max={128} step={1}
                    value={String(value.maxSessions ?? 8)} onChange={(maxSessions) => patch({ maxSessions: numberValue(maxSessions) })} />
            </div>
            <p className="text-xs text-ui-muted">{uiT("sshShellHelp")}</p>
            <div>
                <SettingInputVertical label={uiT("sshTimezone")} value={value.timezone ?? ""}
                    onChange={(timezone) => patch({ timezone })}
                    reminds={[{ value: "", label: uiT("sshTimezoneSystem") }, ...timezoneChoices]}
                    showAllOnFocus placeholder={uiT("sshTimezoneSystem")} spellCheck={false} autoComplete="off" />
                <p className="mt-1 text-xs text-ui-muted">{uiT("sshTimezoneHelp")}</p>
            </div>
            <FormSection title="SFTP">
                <p className="text-sm text-ui-muted">{uiT("sshSFTPHelp")}</p>
                <InputList title={uiT("sshSFTPReadOnlyPaths")} data={value.sftpReadOnlyPaths}
                    onChange={(sftpReadOnlyPaths) => patch({ sftpReadOnlyPaths })} placeholder="/srv/archive" />
                <p className="text-xs text-ui-muted">{uiT("sshSFTPReadOnlyHelp")}</p>
            </FormSection>
            <FormSection title={uiT("sshHostLoopbackTitle")}>
                <SSHHostLoopbackEditor value={value.hostLoopback} onChange={(hostLoopback) => patch({ hostLoopback })} ssh={service}
                    supported={!capabilities || (capabilities.platform === "linux" && capabilities.protocols.includes("ssh"))} />
            </FormSection>
            <div>
                <p className="mb-2 text-sm font-medium text-ui-heading">{uiT("sshAuthorizedPublicKey")}</p>
                <Textarea code rows={3} value={value.authorizedKey} onChange={(event) => patch({ authorizedKey: event.target.value })}
                    placeholder="ssh-ed25519 AAAA... user@device" />
            </div>
            <Segmented
                label={uiT("pqMode")}
                value={value.pqMode === "require" ? "require" : "prefer"}
                items={[
                    { value: "prefer", label: uiT("pqModePrefer") },
                    { value: "require", label: uiT("pqModeRequire") },
                ]}
                onChange={(pqMode) => patch({ pqMode: pqMode === "require" ? "require" : "" })}
            />
            <p className="text-xs text-ui-muted">{uiT("sshHostKeyAutoHelp")}</p>
            <details>
                <summary className="cursor-pointer text-sm text-ui-heading">{uiT("sshAdvancedSettings")}</summary>
                <div className="mt-3 grid gap-4">
                    <div>
                        <p className="mb-2 text-sm font-medium text-ui-heading">{uiT("sshOverrideHostKey")}</p>
                        <Textarea code secret rows={3} value={value.hostKey} onChange={(event) => patch({ hostKey: event.target.value })}
                            placeholder="-----BEGIN PRIVATE KEY-----" />
                    </div>
                    {showParent && <div className="grid gap-2" aria-label={uiT("sshParentNamespaceTitle")} role="group">
                        <p className="text-sm font-medium text-ui-heading">{uiT("sshParentNamespaceTitle")}</p>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="min-w-0">
                                <SettingInputVertical label={uiT("sshParentUID")} type="number" min={0} step={1}
                                    value={parentValue(value.parentNamespaceUID)} placeholder={uiT("sshParentAuto")}
                                    aria-invalid={parentUIDProblem ? true : undefined}
                                    onChange={(id) => patch({ parentNamespaceUID: parentPatch(id) })} />
                                {parentUIDProblem && <p role="alert" className="text-xs text-ui-danger">{uiT(sshIDProblemKey(parentUIDProblem), parentUIDProblem)}</p>}
                            </div>
                            <div className="min-w-0">
                                <SettingInputVertical label={uiT("sshParentGID")} type="number" min={0} step={1}
                                    value={parentValue(value.parentNamespaceGID)} placeholder={uiT("sshParentAuto")}
                                    aria-invalid={parentGIDProblem ? true : undefined}
                                    onChange={(id) => patch({ parentNamespaceGID: parentPatch(id) })} />
                                {parentGIDProblem && <p role="alert" className="text-xs text-ui-danger">{uiT(sshIDProblemKey(parentGIDProblem), parentGIDProblem)}</p>}
                            </div>
                        </div>
                        <p className="text-xs text-ui-muted">{uiT("sshParentHelp")}</p>
                    </div>}
                    <SettingInputVertical label={uiT("sshCgroupRoot")} value={value.cgroupRoot ?? ""}
                        onChange={(cgroupRoot) => patch({ cgroupRoot })} placeholder={rootless ? uiT("sshCgroupRootAuto") : "/sys/fs/cgroup/yuhaiin/ssh/..."} />
                    <p className="text-xs text-ui-muted">{uiT(rootless ? "sshCgroupRootRootlessHelp" : "sshCgroupRootHelp")}</p>
                    <SwitchCard label={uiT("sshEnableIPv6")} checked={value.ipv6}
                        onCheckedChange={(ipv6) => patch({ ipv6 })} />
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <SettingInputVertical label={uiT("sshGatewayIPv4")} value={value.gatewayIPv4 ?? ""}
                            onChange={(gatewayIPv4) => patch({ gatewayIPv4 })} placeholder="172.31.254.1" />
                        <SettingInputVertical label={uiT("sshSessionIPv4")} value={value.sessionIPv4 ?? ""}
                            onChange={(sessionIPv4) => patch({ sessionIPv4 })} placeholder="172.31.254.2/30" />
                        {value.ipv6 && <>
                            <SettingInputVertical label={uiT("sshGatewayIPv6")} value={value.gatewayIPv6 ?? ""}
                                onChange={(gatewayIPv6) => patch({ gatewayIPv6 })} placeholder="fd42:7d2a:9b31::1" />
                            <SettingInputVertical label={uiT("sshSessionIPv6")} value={value.sessionIPv6 ?? ""}
                                onChange={(sessionIPv6) => patch({ sessionIPv6 })} placeholder="fd42:7d2a:9b31::2/64" />
                        </>}
                    </div>
                </div>
            </details>
            <SwitchCard label={uiT("sshUnsafeShellAcknowledgement")} description={uiT(rootless ? "sshUnsafeShellWarningRootless" : "sshUnsafeShellWarning")}
                checked={value.allowUnsafeShell}
                onCheckedChange={(allowUnsafeShell) => patch({ allowUnsafeShell })} />
        </div>
    );
};
