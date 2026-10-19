import React, {useState} from "react";
import {Download} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {FILTERS, LEGEND, MAP_LAYERS} from "@/lib/climate-data";
import {FilterBar} from "@/components/shared-components/FilterBar";
import Image from "next/image";
import {LayerPicker} from "@/components/climate-map-components/LayerPicker";
import {MapLegend} from "@/components/shared-components/MapLegend";

const initialFilters: Record<string, string | null> = Object.fromEntries(
    FILTERS.map((filter) => [filter.id, ""])
)

export default function InteractiveClimateMap() {
    const [filters, setFilters] = useState<Record<string, string | null>>(initialFilters);
    const [layer, setLayer] = useState<string>("osm");

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prevFilters) => ({...prevFilters, [id]: value}));
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        console.log("Filters:", filters);
        console.log("Layer:", layer);
        // TODO: fetch map data based on filters and layer
    };

    return (
        <div className="mx-auto w-full min-w-0 max-w-350">
            <PageHeader
                title="Interactive Climate Map"
                subtitle="27 Gov | 17 Risk Layers | 10 Sectors"
                action={
                    <ActionButton variant="outline" icon={Download} className="w-fit">
                        Export
                    </ActionButton>
                }
            />
            <FilterBar filters={FILTERS} values={filters} onChange={handleFilterChange} onSubmit={handleSubmit}/>
            <div className="mt-8 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8">
                <section aria-label="Map" className="min-w-0 flex-1">
                    {/*{TODO: place map component}*/}
                    <Image src={"/images/Clima.png"}
                           alt={"Interactive map of Egypt showing the selected climate layer(s)"}
                           width={800} height={555}
                           loading="lazy"
                           className="aspect-800/555 w-full rounded-2xl bg-white/60 object-cover"
                    />
                </section>
                <aside className="grid gap-6 md:grid-cols-2 xl:w-83.75 xl:shrink-0 xl:grid-cols-1">
                    <LayerPicker
                        layers={MAP_LAYERS}
                        value={layer}
                        onValueChange={(val) => setLayer(val ?? "osm")}/>
                    <MapLegend items={LEGEND}/>
                </aside>
            </div>
        </div>
    );
}