"use client";

import {FILTERS, LEGEND_ITEMS, SECTORS} from "@/lib/risk-map-data";
import React, {FormEvent, useState} from "react";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Download} from "lucide-react";
import Image from "next/image";
import {FiltersPanel} from "@/components/risk-map-components/FiltersPanel";
import {MapLegend} from "@/components/shared-components/MapLegend";

const initialFilters: Record<string, string | null> = Object.fromEntries(
    FILTERS.map((filter) => [filter.id, ""])
);

export default function RiskMap() {
    const [filters, setFilters] = useState<Record<string, string | null>>(initialFilters);
    const [sectors, setSectors] = useState<string[]>(["retail"]);

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prevFilters) => ({
            ...prevFilters,
            [id]: value,
        }));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // TODO: Implement form submission logic
    }

    return (
        <main className={`mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-28 lg:pr-8 lg:pt-16`}>
            <PageHeader
                title={"Risk Map"}
                subtitle={"Visualizes risks across governorates, highlighting areas to support informed planning and targeted adaptation measures."}
                action={
                    <ActionButton variant={"outline"} icon={Download} className={`w-fit`}>
                        Export
                    </ActionButton>
                }

            />

            <div className="mt-10 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-11">

                <section className="min-w-0 flex-1" aria-label={`Risk Map`}>
                    {/* TODO: replace with actual risk map */}
                    <Image src={"/images/Clima.png"}
                           alt={"Interactive map of Egypt showing the selected climate layer(s)"}
                           width={800} height={555}
                           loading="lazy"
                           className="aspect-800/555 w-full rounded-2xl bg-white/60 object-cover"
                    />
                </section>
                <aside className="grid gap-5 md:grid-cols-2 md:items-start xl:w-80 xl:shrink-0 xl:grid-cols-1">
                    <FiltersPanel
                        sectors={SECTORS}
                        selectedSectors={sectors}
                        onSectorsChange={setSectors}
                        filters={FILTERS}
                        values={filters}
                        onFilterChange={handleFilterChange}
                        onSubmit={handleSubmit}
                    />
                    <MapLegend items={LEGEND_ITEMS}/>
                </aside>
            </div>
        </main>
    );
}