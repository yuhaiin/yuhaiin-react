import { clsx } from "clsx";
import React, { FC } from 'react';
import { ui } from "./styles";

export type Density = "compact" | "normal";

export const Card: FC<{
    children: React.ReactNode,
    className?: string,
    style?: React.CSSProperties,
    interactive?: boolean,
    noMargin?: boolean,
    density?: Density
}> = ({ children, className, style, interactive = false, noMargin = false, density = "normal" }) => (
    <div
        className={clsx(
            "ui-card flex flex-col relative overflow-hidden",
            ui.card,
            interactive && ui.cardInteractive,
            !noMargin && (density === "compact" ? "mb-3" : "mb-6"),
            className
        )}
        style={style}
    >
        {children}
    </div>
);

export const CardHeader: FC<{ children: React.ReactNode, className?: string, style?: React.CSSProperties }> = ({ children, className, style }) => (
    <div className={clsx("flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-ui-border", className)} style={style}>
        {children}
    </div>
);

export const CardBody: FC<{ children: React.ReactNode, className?: string, style?: React.CSSProperties }> = ({ children, className, style }) => (
    <div className={clsx("grow p-4", className)} style={style}>
        {children}
    </div>
);

export const CardTitle: FC<{ children: React.ReactNode, className?: string, style?: React.CSSProperties }> = ({ children, className, style }) => (
    <div className={clsx("flex items-center mb-3", ui.pageTitle, className)} style={style}>
        {children}
    </div>
);

export const CardFooter: FC<{
    children: React.ReactNode,
    className?: string,
    style?: React.CSSProperties,
    bordered?: boolean,
    compact?: boolean
}> = ({ children, className, style, bordered = true, compact = false }) => (
    <div
        className={clsx(
            compact ? "px-4 py-3" : "px-4 py-4",
            "bg-transparent",
            bordered && "border-t border-ui-border",
            className
        )}
        style={style}
    >
        {children}
    </div>
);

export const MainContainer: FC<{ children: React.ReactNode, className?: string, style?: React.CSSProperties }> = ({ children, className, style }) => (
    <div className={clsx("min-w-0 w-full", className)} style={style}>
        {children}
    </div>
);

export const SettingsBox: FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="p-4 bg-ui-surface-muted/50 rounded-ui-md">
        {children}
    </div>
);
