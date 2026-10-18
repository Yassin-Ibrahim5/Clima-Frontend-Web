"use client"
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "@/components/ui/select";
import {cn} from "@/lib/utils";

export interface FilterOption {
    value: string;
    label: string;
}

export interface FilterSelectProps {
    id: string;
    label: string;
    options: FilterOption[];
    value?: string | null;
    onValueChange: (id: string, value: string | null) => void;
    triggerClassName?: string;
}

export function FilterSelect({
                                 id,
                                 label,
                                 options = [],
                                 value,
                                 onValueChange,
                                 triggerClassName: triggerClassName,
                             }: FilterSelectProps) {
    const hasOptions = options && options.length > 0;
    return (
        <Select disabled={!hasOptions} name={id} value={value || ""} onValueChange={(v) => onValueChange(id, v)}>
            <SelectTrigger
                aria-label={label}
                className={cn(`h-10 w-full rounded-2xl border-gray-500 bg-gray-50 px-3 py-2 text-sm text-gray-950 shadow-none focus-visible:border-gray-500 focus-visible:ring-2 focus-visible:ring-[#1F9261] focus-visible:ring-offset-2 data-[size=default]:h-10 data-[placeholder]:text-gray-950`, triggerClassName)}>
                <SelectValue placeholder={hasOptions ? label : "No options available"}/>
            </SelectTrigger>
            <SelectContent>
                {options.map((option) => (
                    <SelectItem key={option.value} value={option.label}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    )
}