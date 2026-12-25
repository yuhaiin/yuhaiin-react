import { RequireBackendCapability, useBackendCapability } from "@/hooks/use-backend-capability";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SettingSelectVertical } from "./v2/select";

const capability = "post-quantum.v1";

/**
 * Hides settings an older Core would ignore, so nobody relies on a requirement
 * that is not enforced. A setting that already has a value stays visible.
 */
export function PostQuantumSetting({ active, children }: { active: boolean; children: ReactNode }) {
    return active ? <>{children}</> : <RequireBackendCapability name={capability}>{children}</RequireBackendCapability>;
}

/** Edits a prefer/require mode. Prefer is the default and is saved as unset. */
export function PostQuantumModeSelect({ value, disabled, off = false, onChange }: {
    value?: string;
    disabled?: boolean;
    off?: boolean;
    onChange: (value: string | undefined) => void;
}) {
    const { t } = useTranslation("ui");
    const values: [string, string][] = [[t("pqModePrefer"), "prefer"], [t("pqModeRequire"), "require"]];
    if (off) values.push([t("pqModeOff"), "off"]);
    return <PostQuantumSetting active={!!value}>
        <SettingSelectVertical label={t("pqMode")} value={value || "prefer"} values={values} disabled={disabled}
            onChange={mode => onChange(mode === "prefer" ? undefined : mode)} />
    </PostQuantumSetting>;
}

const defaultAEADMethod = "Chacha20Poly1305";

export function AEADMethodSelect({ value, disabled, onChange }: {
    value?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}) {
    const { t } = useTranslation("ui");
    const supported = useBackendCapability(capability);
    const current = value || defaultAEADMethod;
    const values: [string, string][] = [];
    for (const method of [defaultAEADMethod, "XChacha20Poly1305"]) values.push([method, method]);
    for (const method of ["Chacha20Poly1305-MLKEM768", "XChacha20Poly1305-MLKEM768"]) {
        if (supported || current === method) values.push([t("aeadPostQuantum", { method }), method]);
    }
    if (!values.some(([, method]) => method === current)) values.push([current, current]);
    return <div className="min-w-0">
        <SettingSelectVertical label={t("cryptoMethod")} value={current} values={values} disabled={disabled} onChange={onChange} />
        <p className="text-xs text-ui-muted">{t("aeadMethodHelp")}</p>
    </div>;
}
