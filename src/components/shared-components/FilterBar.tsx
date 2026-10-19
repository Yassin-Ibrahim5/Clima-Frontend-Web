"use client";

import {RefreshCw} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import React from "react";
import {cn} from "@/lib/utils";

export interface FilterConfig {
    id: string;
    label: string;
    options?: FilterOption[];
}

export interface FilterBarProps {
    filters: FilterConfig[];
    values: Record<string, string | null>;
    onChange: (id: string, value: string | null) => void;
    onSubmit: (e: React.SubmitEvent<HTMLFormElement>) => void;
    className?: string;
}

export function FilterBar(
    {filters, values, onChange, onSubmit, className}: FilterBarProps) {

    return (
        <form
            onSubmit={onSubmit}
            aria-label="Map filters"
            className={cn("mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5", className)}
        >
            {filters.map((f) => (
                <FilterSelect
                    key={f.id}
                    {...f}
                    options={f.options ?? []}
                    value={values[f.id] ?? undefined}
                    onValueChange={onChange}
                />
            ))}
            <ActionButton type="submit" icon={RefreshCw} className="w-1/2 justify-center justify-self-end">
                Update
            </ActionButton>
        </form>
    )
}