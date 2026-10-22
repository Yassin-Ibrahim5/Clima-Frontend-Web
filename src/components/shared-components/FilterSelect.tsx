"use client"
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";
import {cn} from "@/lib/utils";

export interface FilterOption {
    value: string;
    label: string;
}

export interface FilterConfig {
    id: string;
    label: string;
    options?: FilterOption[];
    disabled?: boolean;
}

interface FilterSelectProps extends FilterConfig {
    value: string;
    onValueChange: (id: string, value: string) => void;
    /** Overrides for the trigger (e.g. a different background or text size). */
    triggerClassName?: string;
}

export function FilterSelect({
                                 id,
                                 label,
                                 options = [],
                                 disabled,
                                 value,
                                 onValueChange,
                                 triggerClassName,
                             }: FilterSelectProps) {
    return (
        <Select
            name={id}
            items={options}
            disabled={disabled}
            // Base UI uses `null` for "nothing selected" and may emit `null` on change.
            value={value || null}
            onValueChange={(v: string | null) => onValueChange(id, v ?? "")}
        >
            <SelectTrigger
                aria-label={label}
                className={cn(
                    "h-10 w-full rounded-2xl border-gray-500 bg-gray-50 px-3 py-2 text-xs text-gray-950 shadow-none focus-visible:border-gray-500 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 data-[size=default]:h-10 data-placeholder:text-gray-950 dark:bg-gray-50 dark:hover:bg-gray-50",
                    triggerClassName
                )}
            >
                <SelectValue placeholder={label} />
            </SelectTrigger>
            <SelectContent>
                {options.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}