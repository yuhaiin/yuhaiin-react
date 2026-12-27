import { useTranslation } from 'react-i18next';
import { Button } from "@/component/v2/button";
import { Dropdown, DropdownContent, DropdownItem, DropdownTrigger } from "@/component/v2/dropdown";
import { Input } from "@/component/v2/input";
import clsx from "clsx";
import { Check, ChevronDown, Layers, Search } from "lucide-react";
import { FC, useState } from "react";

export const GROUP_VIRTUALIZE_THRESHOLD = 60;

export const GroupPicker: FC<{
    groups: string[];
    counts: Map<string, number>;
    value: string;
    onChange: (group: string) => void;
}> = ({ groups, counts, value, onChange }) => {
    const { t: uiT } = useTranslation('ui');

    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState("");

    const changeOpen = (next: boolean) => {
        setOpen(next);
        if (!next) setFilter("");
    };

    const filtered = filter.trim()
        ? groups.filter((group) => group.toLowerCase().includes(filter.trim().toLowerCase()))
        : groups;
    const selectedCount = counts.get(value) ?? 0;

    return (
        <Dropdown open={open} onOpenChange={changeOpen}>
            <DropdownTrigger asChild>
                <Button
                    type="button"
                    variant="outline-secondary"
                    className="h-8 w-full min-w-0 justify-between gap-2 rounded-ui-md border-transparent bg-transparent px-1 text-sm font-medium"
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <Layers size={15} className="shrink-0 opacity-70" />
                        <span className="truncate">{value || "Select group"}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                        {value && (
                            <span className="rounded-ui-sm bg-ui-surface-muted px-1.5 py-0.5 text-xs tabular-nums text-ui-muted">
                                {selectedCount}
                            </span>
                        )}
                        <ChevronDown size={14} className="opacity-60" />
                    </span>
                </Button>
            </DropdownTrigger>
            <DropdownContent
                align="start"
                className="min-w-[min(320px,calc(100vw-2rem))] w-[var(--radix-dropdown-menu-trigger-width)] max-w-[min(420px,calc(100vw-2rem))]"
            >
                <div
                    className="sticky top-0 z-10 border-b border-ui-border bg-ui-surface px-2 pb-2 pt-1"
                    onKeyDown={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                >
                    <div className="relative">
                        <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ui-muted" />
                        <Input
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            placeholder={uiT("filterGroups")}
                            onKeyDown={event => {
                                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                                    event.preventDefault();
                                    const choices = event.currentTarget.closest('[role="menu"]')?.querySelectorAll<HTMLElement>('[role="menuitem"]');
                                    const choice = event.key === 'ArrowDown' ? choices?.[0] : choices?.[choices.length - 1];
                                    choice?.focus();
                                } else if (event.key === 'Escape') {
                                    event.preventDefault(); changeOpen(false);
                                }
                            }}
                            className="h-8 pl-8 text-sm"
                        />
                    </div>
                </div>
                {filtered.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-ui-muted">{uiT("noMatchingGroups")}</div>
                ) : (
                    filtered.map((group) => {
                        const active = group === value;
                        const count = counts.get(group) ?? 0;
                        return (
                            <DropdownItem
                                key={group}
                                className={clsx("gap-2", active && "bg-ui-primary-soft text-ui-primary")}
                                onSelect={() => onChange(group)}
                            >
                                <span className="min-w-0 flex-1 truncate font-medium">{group}</span>
                                <span className={clsx(
                                    "rounded-full px-1.5 py-0.5 text-xs font-semibold",
                                    active ? "bg-ui-primary/15 text-ui-primary" : "bg-ui-chip text-ui-chip-fg"
                                )}>
                                    {count}
                                </span>
                                {active && <Check size={14} className="shrink-0 text-ui-primary" />}
                            </DropdownItem>
                        );
                    })
                )}
            </DropdownContent>
        </Dropdown>
    );
};
