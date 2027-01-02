import { useBackendCapability } from "@/hooks/use-backend-capability";
import { SettingSelectVertical } from "@/ui/forms";
import { useTranslation } from "react-i18next";

const defaultMethod = "Chacha20Poly1305";

/**
 * Offers the ML-KEM-768 methods only on a Core that knows them: an older one
 * silently runs an unknown method as Chacha20Poly1305. A saved method stays listed.
 */
export function AEADMethodSelect({ value, disabled, onChange }: {
    value?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}) {
    const { t } = useTranslation("ui");
    const supported = useBackendCapability("post-quantum.v1");
    const current = value || defaultMethod;
    const values: [string, string][] = [defaultMethod, "XChacha20Poly1305"].map(method => [method, method]);
    for (const method of ["Chacha20Poly1305-MLKEM768", "XChacha20Poly1305-MLKEM768"]) {
        if (supported || current === method) values.push([t("aeadPostQuantum", { method }), method]);
    }
    if (!values.some(([, method]) => method === current)) values.push([current, current]);
    return <div className="min-w-0">
        <SettingSelectVertical label={t("cryptoMethod")} value={current} values={values} disabled={disabled} onChange={onChange} />
        <p className="text-xs text-ui-muted">{t("aeadMethodHelp")}</p>
    </div>;
}
