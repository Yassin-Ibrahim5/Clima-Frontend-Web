import type {HTMLAttributes} from "react";
import type {Tone} from "@/lib/dashboard-data";
import {cn} from "@/lib/utils";

const TONE_CLASS: Record<Tone, string> = {
    "success": "bg-emerald-600",
    "warning": "bg-amber-300",
    "danger": "bg-red-500",
};

interface BarProps extends HTMLAttributes<HTMLDivElement> {
    percent: number;
    tone?: Tone;
}

export function Bar({percent, tone = "success", className, style, ...props}: BarProps) {
    return (
        <div
            className={cn("h-6", TONE_CLASS[tone], className)}
            style={{width: `${Math.min(100, Math.max(0, percent))}%`, ...style}}
            {...props}
        />
    )
}