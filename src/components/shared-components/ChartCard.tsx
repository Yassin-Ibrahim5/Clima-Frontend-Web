"use client";

import {ReactNode, useId} from "react";
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const cardClass = "gap-0 rounded-2xl border-gray-500 bg-gray-50 px-5 py-6 shadow-none";

interface ChartCardProps {
    title: string;
    description: string;
    summary: { label: string, value: string };
    children: ReactNode;
    className?: string;
    headerClassName?: string;
}

export function ChartCard({
                              title, description, summary, children, className, headerClassName,
                          }: ChartCardProps) {
    const {t} = useLocale();
    const titleId = useId();
    return (<Card
        role="region"
        aria-labelledby={titleId}
        className={cn(cardClass, "gap-3.5", className)}>
        <CardHeader className={cn("h-16 content-start gap-1.25 px-0", headerClassName)}>
            <CardTitle
                id={titleId}
                role={"heading"}
                aria-level={2}
                className="text-base font-semibold leading-4 text-gray-950">
                {t(title)}
            </CardTitle>
            <CardDescription className="text-xs leading-5 text-gray-500">
                {t(description)}
            </CardDescription>
        </CardHeader>
        <CardContent className="px-0">{children}</CardContent>
        <CardFooter className="flex-col items-start gap-1.25 px-0">
            <p className="text-sm font-medium leading-4 text-gray-950">
                {t(summary.label)}
            </p>
            <p className="text-sm font-normal leading-4 text-gray-500">
                {summary.value}
            </p>
        </CardFooter>
    </Card>);
}

interface PanelCardProps {
    title: string;
    description?: string;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}

export function PanelCard({
                              title, description, children, className, contentClassName,
                          }: PanelCardProps) {
    const {t} = useLocale();
    const titleId = useId();
    return (<Card
        role="region"
        aria-labelledby={titleId}
        className={cn(cardClass, "gap-1.25", className)}
    >
        <CardHeader className="gap-1.25 border-b border-gray-400 px-0 py-2.5 [.border-b]:pb-2.5">
            <CardTitle
                id={titleId}
                role={"heading"}
                aria-level={2}
                className="text-base font-medium leading-4 text-gray-950"
            >
                {t(title)}
            </CardTitle>
            {description && (<CardDescription className="text-xs leading-5 text-gray-500">
                {t(description)}
            </CardDescription>)}
        </CardHeader>
        <CardContent className={cn("px-0", contentClassName)}>
            {children}
        </CardContent>
    </Card>)
}
