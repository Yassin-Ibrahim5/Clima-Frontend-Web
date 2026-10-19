"use client";

import {ALERTS, CLIMATE_CHANGES, FILTERS, GOVERNORATE_RISKS, SECTOR_RISKS} from "@/lib/dashboard-data";
import React, {useState} from "react";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Download} from "lucide-react";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {RiskLayersBySector} from "@/components/dashboard-components/RiskLayersBySector";
import {PriorityGovernorates} from "@/components/dashboard-components/PriorityGovernorates";
import {ClimateChanges} from "@/components/dashboard-components/ClimateChanges";
import {AlertsPanel} from "@/components/dashboard-components/AlertsPanel";

const initialFilters: Record<string, string | null> = Object.fromEntries(
    FILTERS.map((f) => [f.id, ""])
);

export default function Dashboard() {
    const [filters, setFilters] = useState<Record<string, string | null>>(initialFilters);

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prevFilters) => ({
            ...prevFilters,
            [id]: value,
        }));
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // TODO: fetch dashboard data using 'filters'
    };

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <PageHeader
                title="ECIP DASHBOARD"
                subtitle="27 Gov | 17 Risk Layers | 10 Sectors"
                action={
                    <ActionButton variant="outline" icon={Download} className="w-fit">
                        Export
                    </ActionButton>
                }
            />

            <FilterBar className="mt-7 xl grid-cols-[repeat(5,minmax(0,1fr))_auto]" filters={FILTERS} values={filters}
                       onChange={handleFilterChange} onSubmit={handleSubmit}/>
            <div className="mt-10 flex flex-col gap-9">
                <div className="grid gap-8 lg:grid-cols-[628fr_508fr]">
                    <RiskLayersBySector sectors={SECTOR_RISKS}/>
                    <PriorityGovernorates items={GOVERNORATE_RISKS}/>
                </div>
                <div className="grid gap-7 lg:grid-cols-[768fr_384fr]">
                    <ClimateChanges changes={CLIMATE_CHANGES}/>
                    <AlertsPanel alerts={ALERTS}/>
                </div>
            </div>
        </main>
    );
}