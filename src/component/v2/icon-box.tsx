import { clsx } from "clsx";
import React, { FC } from 'react';
import { Badge } from "./badge";
import { iconToneStyles, type IconTone } from "./styles";

export const IconBadge: FC<{ icon: React.ElementType, text: string | number, color?: "primary" | "secondary" | "success" | "danger" | "warning" | "info" }> = ({ icon: Icon, text, color = "secondary" }) => (
    <Badge variant={color} className="flex shrink-0 items-center gap-1 px-2 py-1 text-xs whitespace-nowrap">
        <Icon size={12} />
        <span>{text}</span>
    </Badge>
);

function resolveIconToneStyle(options: {
    tone?: IconTone;
    color?: string;
    borderColor?: string;
    background?: string;
}) {
    const tone = options.tone ?? (options.color ? undefined : "neutral");
    const toneStyle = tone ? iconToneStyles[tone] : undefined;
    const color = options.color ?? toneStyle?.color ?? "var(--color-primary)";
    const borderColor = options.borderColor
        ?? toneStyle?.border
        ?? (options.color ? `${options.color}33` : iconToneStyles.primary.border);
    const background = options.background
        ?? toneStyle?.background
        ?? (options.color ? `${options.color}1A` : iconToneStyles.primary.background);
    return { color, borderColor, background };
}

export const IconBox: FC<{
    icon: React.ElementType,
    color?: string,
    tone?: IconTone,
    borderColor?: string,
    background?: string,
    className?: string,
    textClassName?: string,
    title?: string,
    description?: string,
    style?: React.CSSProperties
}> = ({ icon: Icon, color, tone, borderColor, background, className, textClassName, style, title, description }) => {
    const resolved = resolveIconToneStyle({ tone, color, borderColor, background });
    return (
        <div className="flex items-center min-w-0">
            <div
                className={clsx("flex shrink-0 items-center justify-center w-icon-lg h-icon-lg mr-3 text-xl rounded-ui-md", className)}
                style={{ color: resolved.color, borderColor: resolved.borderColor, background: resolved.background, ...style }}
            >
                <Icon />
            </div>
            {title &&
                <div className={clsx("min-w-0", textClassName)} title={`${title}${description ? ` - ${description}` : ''}`}>
                    <h5 className="mb-0 text-base font-medium truncate text-ui-heading">{title}</h5>
                    <small className="block text-ui-muted leading-snug sm:truncate">{description}</small>
                </div>
            }
        </div>
    );
};

export const IconBoxRounded: FC<{
    icon: React.ElementType,
    color?: string,
    tone?: IconTone,
    borderColor?: string,
    background?: string,
    className?: string,
    style?: React.CSSProperties
}> = ({ icon: Icon, color, tone, borderColor, background, className, style }) => {
    const resolved = resolveIconToneStyle({ tone, color, borderColor, background });
    return (
        <div
            className={clsx("flex shrink-0 items-center justify-center w-icon-lg h-icon-lg rounded-full border", className)}
            style={{ color: resolved.color, borderColor: resolved.borderColor, background: resolved.background, ...style }}
        >
            <Icon />
        </div>
    );
};
