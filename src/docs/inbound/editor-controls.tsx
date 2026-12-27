import { useTranslation } from 'react-i18next';
import { ToggleGroup, ToggleItem } from "@/component/v2/togglegroup";
import { FC } from "react";

/** Human labels for contract enums; the raw value stays the stored one. */
export function useTypeLabels() {
    const { t: uiT } = useTranslation('ui');
    return {
        protocol: (type: string) => uiT(`inboundEditor.protocolType.${type}`, { defaultValue: type }),
        protocolHelp: (type: string) => uiT(`inboundEditor.protocolHelp.${type}`, { defaultValue: "" }),
        network: (type: string) => uiT(`inboundEditor.networkType.${type}`, { defaultValue: type }),
        transport: (type: string) => uiT(`inboundEditor.transportType.${type}`, { defaultValue: type }),
    };
}

/** A small segmented control that applies the choice immediately. */
export const Segmented: FC<{
    label: string;
    value: string;
    items: { value: string; label: string }[];
    onChange: (value: string) => void;
}> = ({ label, value, items, onChange }) => (
    <ToggleGroup type="single" aria-label={label} value={value} onValueChange={(next) => next && next !== value && onChange(next)} className="flex w-full">
        {/* Equal widths on one line; a long label truncates instead of wrapping to a second row. */}
        {items.map(item => <ToggleItem key={item.value} value={item.value} title={item.label} className="min-w-0 flex-1 basis-0 overflow-hidden whitespace-nowrap px-2">{item.label}</ToggleItem>)}
    </ToggleGroup>
);
