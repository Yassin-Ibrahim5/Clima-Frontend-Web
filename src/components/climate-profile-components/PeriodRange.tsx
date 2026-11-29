"use client";

import {type FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const yearTriggerClass = "bg-background text-sm text-accent-foreground data-placeholder:text-accent-foreground dark:bg-background dark:hover:bg-background";

interface PeriodRangeProps {
    id: string;
    label: string;
    from?: string | null;
    to?: string | null;
    options: FilterOption[];
    onChange: (part: "from" | "to", value: string | null) => void;
    className?: string;
}

export function PeriodRange({id, label, from, to, options, onChange, className}: PeriodRangeProps) {
    const {t} = useLocale();
    return (
        <div className={cn("flex w-full flex-col gap-2.5 sm:w-96", className)}>
            <span className="text-base leading-6 text-gray-950">
                {label}
            </span>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.25">
                <FilterSelect
                    id={`${id}From`}
                    label={`${label} start year`}
                    options={options}
                    value={from ?? ""}
                    onValueChange={(_, v) => onChange("from", v)}
                    triggerClassName={yearTriggerClass}
                />
                <span className="text-xs leading-5 text-gray-950">{t("To")}</span>
                <FilterSelect
                    id={`${id}To`}
                    label={`${label} end year`}
                    options={options}
                    value={to ?? ""}
                    onValueChange={(_, v) => onChange("to", v)}
                    triggerClassName={yearTriggerClass}
                />
            </div>
        </div>
    );
}
