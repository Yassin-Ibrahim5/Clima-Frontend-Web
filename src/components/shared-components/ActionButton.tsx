"use client";

import {Button} from "@/components/ui/button";
import {cn} from "@/lib/utils";
import React from "react";
import {useLocale} from "@/components/shared-components/locale-provider";

const styles = {
    outline:
        "border-gray-950 bg-transparent text-gray-950 hover:bg-gray-950/5 hover:text-gray-950 focus-visible:border-gray-950 dark:border-gray-400 dark:bg-transparent dark:text-gray-100 dark:hover:bg-white/10 dark:hover:text-white",
    solid: "bg-[#1F9261] text-gray-200 hover:bg-[#177a51]"
};

export interface ActionButtonProps extends Omit<React.ComponentProps<typeof Button>, "variant"> {
    variant?: "solid" | "outline";
    icon?: React.ElementType;
}

export function ActionButton({
    variant = "solid",
    icon: Icon,
    className,
    children,
    ...props
} : ActionButtonProps) {
    const {t} = useLocale();
    return (
        <Button
            variant={variant === "outline" ? "outline" : "default"}
            className={cn(
                "h-10 gap-2 rounded-2xl px-4 py-2 text-[13px] font-normal shadow-none has-[>svg]:px-4",
                "focus-visible:ring-2 focus-visible:ring-[#1F9261] focus-visible:ring-offset-2",
                styles[variant],
                className
            )}
            {...props}
            >
            {Icon && <Icon className="h-4 w-4" />}
            {typeof children === "string" ? t(children) : children}
        </Button>
    )
}
