"use client";

import React from "react";
import {useLocale} from "@/components/shared-components/locale-provider";

export interface PageHeaderProps {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    action?: React.ReactNode;
}

export function PageHeader({title, subtitle, action}: PageHeaderProps) {
    const {t} = useLocale();
    return (
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <h1 className="text-3xl font-medium leading-tight sm:text-4xl lg:text-5xl xl:text-6xl">
                    {typeof title === "string" ? t(title) : title}
                </h1>
                {subtitle && <p className="text-base mt-1 text-gray-700">{typeof subtitle === "string" ? t(subtitle) : subtitle}</p>}
            </div>
            {action}
        </header>
    )
}
