import React, { FC } from 'react';
import { cn, ui } from "./styles";
import { type Density } from "./card";

export const ListItem: FC<{
    children: React.ReactNode,
    className?: string,
    style?: React.CSSProperties,
    onClick?: () => void,
    selected?: boolean,
    disabled?: boolean,
    density?: Density,
    flat?: boolean
}> = ({ children, className, style, onClick, selected = false, disabled = false, density = "normal", flat = false }) => (
    <div
        className={cn(
            flat ? "flex items-center cursor-pointer transition-colors duration-150" : ui.listRow,
            !flat && density === "compact" && "min-h-0 p-3",
            selected && "border-ui-border-strong bg-ui-selected text-ui-heading",
            onClick && ui.focusRing,
            disabled ? "cursor-not-allowed opacity-60" : onClick && "cursor-pointer",
            !disabled && onClick && !flat && "transition-[color,background-color,border-color,transform] active:bg-ui-list-hover motion-safe:active:scale-[0.99]",
            className
        )}
        style={style}
        onClick={disabled ? undefined : onClick}
        role={onClick ? "button" : undefined}
        tabIndex={onClick && !disabled ? 0 : undefined}
        onKeyDown={event => {
            if (!disabled && onClick && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                onClick();
            }
        }}
        aria-disabled={disabled || undefined}
    >
        {children}
    </div>
);
