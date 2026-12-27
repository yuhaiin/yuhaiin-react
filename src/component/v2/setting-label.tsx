import { clsx } from "clsx";
import React, { FC } from 'react';
import { ui } from "./styles";

interface SettingLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
    children: React.ReactNode;
}

export const SettingLabel: FC<SettingLabelProps> = ({
    children,
    className,
    ...props
}) => (
    <label
        className={clsx(
            ui.sectionLabel,
            className
        )}
        {...props}
    >
        {children}
    </label>
);
