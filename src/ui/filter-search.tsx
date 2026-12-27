import { clsx } from "clsx";
import { Search, X } from 'lucide-react';
import React, { FC, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ui } from "./styles";

const FILTER_SEARCH_DELAY = 200;

export const FilterSearch: FC<{
    onSearch: (str: string) => void,
    className?: string,
    style?: React.CSSProperties, size?: 'sm' | 'lg',
    inputStyle?: React.CSSProperties,
    inputClassName?: string,
}> = ({ onSearch, className, style, size, inputStyle, inputClassName }) => {
    const { t } = useTranslation('common');
    const [filterInput, setFilterInput] = useState('');
    const composing = useRef(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);

    const emit = (value: string, delay = 0) => {
        clearTimeout(timer.current);
        if (delay) timer.current = setTimeout(() => onSearch(value.toLowerCase()), delay);
        else onSearch(value.toLowerCase());
    };
    const clear = () => {
        setFilterInput('');
        emit('');
    };

    return (
        <div className={clsx("relative", className)} style={style}>
            <div
                className={clsx("absolute top-1/2 -translate-y-1/2 text-ui-muted pointer-events-none", size === 'sm' ? "left-[0.8rem]" : "left-4")}
            >
                <Search size={size === 'sm' ? 14 : 18} />
            </div>
            <input
                value={filterInput}
                onChange={(e) => {
                    setFilterInput(e.target.value);
                    // An IME's unconverted text is not a query yet.
                    if (!composing.current) emit(e.target.value, FILTER_SEARCH_DELAY);
                }}
                onCompositionStart={() => {
                    composing.current = true;
                    clearTimeout(timer.current);
                }}
                onCompositionEnd={(e) => {
                    composing.current = false;
                    emit(e.currentTarget.value, FILTER_SEARCH_DELAY);
                }}
                placeholder={t('state.search')}
                onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === 'Enter') emit(filterInput);
                    if (e.key === 'Escape' && filterInput) {
                        e.stopPropagation();
                        clear();
                    }
                }}
                className={clsx(
                    "w-full bg-ui-surface-muted border border-ui-border rounded-ui-md focus:bg-ui-bg focus:border-ui-primary focus:outline-none transition-colors",
                    size === 'sm' ? "h-8 pl-10 pr-8 max-sm:h-11 max-sm:pr-11 max-sm:text-base text-sm" : "h-10 pl-12 pr-10 max-sm:h-11 max-sm:pr-11 max-sm:text-base",
                    inputClassName
                )}
                style={inputStyle}
                autoComplete="off"
            />
            {filterInput && (
                <button
                    type="button"
                    aria-label={t('dateTime.clear')}
                    onClick={clear}
                    className={clsx("absolute inset-y-0 right-0 flex w-8 items-center justify-center rounded-ui-md border-0 bg-transparent text-ui-muted hover:text-ui-fg max-sm:w-11", ui.focusRing)}
                >
                    <X size={size === 'sm' ? 14 : 16} aria-hidden="true" />
                </button>
            )}
        </div>
    );
};
