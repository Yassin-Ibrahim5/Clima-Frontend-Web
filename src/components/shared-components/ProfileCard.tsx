"use client";

import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {cn} from "@/lib/utils";
import {ReactNode, useId} from "react";
import {useLocale} from "@/components/shared-components/locale-provider";

const VARIANTS = {
    chart: {
        card: "bg-background gap-6 px-6 py-7",
        header: "gap-2",
        title: "text-foreground",
        description: "text-sm leading-5 text-muted-foreground"
    },
    info: {
        card: "bg-gray-50 gap-6 px-9 py-8",
        header: "gap-2.5",
        title: "text-black",
        description: "text-xs leading-5 text-gray-500",
    },
} as const;

interface ProfileCardProps {
    title: string;
    description?: string;
    variant?: keyof typeof VARIANTS;
    className?: string;
    titleClassName?: string;
    titleParams?: Record<string, string | number>;
    descriptionParams?: Record<string, string | number>;
    children: ReactNode;
}

export function ProfileCard({
                                title,
                                description,
                                variant = "chart",
                                className,
                                titleClassName,
                                titleParams,
                                descriptionParams,
                                children
                            }: ProfileCardProps) {
    const {t} = useLocale();
    const titleId = useId();
    const v = VARIANTS[variant];
    return (
        <Card
            role="region"
            aria-labelledby={titleId}
            className={cn("rounded-2xl border border-gray-500 shadow-none ring-0", v.card, className)}
        >
            <CardHeader className={cn("px-0", v.header)}>
                <CardTitle
                    id={titleId}
                    role="heading"
                    aria-level={2}
                    className={cn("text-xl font-normal leading-8", v.title, titleClassName)}
                >
                    {t(title, titleParams)}
                </CardTitle>
                {description &&
                    (<CardDescription className={v.description}>{t(description, descriptionParams)}</CardDescription>)
                }
            </CardHeader>
            <CardContent className={"px-0"}>{children}</CardContent>
        </Card>
    )
}
