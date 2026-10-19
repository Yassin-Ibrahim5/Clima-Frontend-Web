"use client";

import {SectorOption} from "@/lib/risk-map-data";
import {FilterConfig} from "@/components/shared-components/FilterBar";
import {FormEventHandler} from "react";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {SectorFilter} from "@/components/risk-map-components/SectorFilter";
import {Separator} from "@/components/ui/separator";
import {FilterSelect} from "@/components/shared-components/FilterSelect";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {RefreshCw} from "lucide-react";

interface FiltersPanelProps {
    sectors: SectorOption[];
    selectedSectors: string[];
    onSectorsChange: (ids: string[]) => void;
    filters: FilterConfig[];
    values: Record<string, string | null>;
    onFilterChange: (id: string, value: string | null) => void;
    onSubmit: FormEventHandler<HTMLFormElement>;
}

export function FiltersPanel({
    sectors,
    selectedSectors,
    onSectorsChange,
    filters,
    values,
    onFilterChange,
    onSubmit
} : FiltersPanelProps) {
    return (
        <ProfileCard
            variant="info"
            title={"Filters"}
            className={`gap-3.5 px-4 py-6`}
            titleClassName={`font-medium`}
        >
            <form onSubmit={onSubmit} className={`flex flex-col gap-3.5`}>
                <SectorFilter sectors={sectors} selected={selectedSectors} onChange={onSectorsChange}/>
                <Separator className={`bg-gray-500`}/>
                <div className="grid grid-cols-2 gap-4 py-2.5">
                    {filters.map((f) => (
                        <FilterSelect
                            key={f.id}
                            id={f.id}
                            label={f.label}
                            options={f.options ?? []}
                            value={values[f.id] ?? ""}
                            onValueChange={onFilterChange}
                        />
                    ))}
                </div>
                <ActionButton type="submit" icon={RefreshCw} className={`w-full justify-center`}>
                    Update
                </ActionButton>
            </form>
        </ProfileCard>
    );
}