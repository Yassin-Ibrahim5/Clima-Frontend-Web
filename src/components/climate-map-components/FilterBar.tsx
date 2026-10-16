"use client";

import {RefreshCw} from "lucide-react";
import {ActionButton} from "@/components/ActionButton";
import {FilterSelect, FilterOption} from "@/components/climate-map-components/FilterSelect";
import React from "react";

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
}

export function FilterBar(
    {filters, values, onChange, onSubmit} : FilterBarProps){

    return (
        <form
            onSubmit={onSubmit}
            aria-label="Map filters"
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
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
            <ActionButton type="submit" icon={RefreshCw} className="justify-center">
                Update
            </ActionButton>
        </form>
    )
}