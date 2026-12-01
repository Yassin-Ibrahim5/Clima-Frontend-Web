"use client";

import dynamic from "next/dynamic";
import {useMemo, useState, type FormEvent} from "react";
import {useMutation, useQuery} from "@tanstack/react-query";
import type {MarkazFeatureCollection, RiskLayersParams} from "@/lib/api";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {useLocale} from "@/components/shared-components/locale-provider";
import {FilterSelect, type FilterConfig} from "@/components/shared-components/FilterSelect";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import {SectorFilter} from "@/components/risk-map-components/SectorFilter";
import type {SectorOption} from "@/lib/risk-map-data";
import {
    FILTERS,
    getRiskLayerLegend,
    getRiskLayerLegendTitle,
    HISTORICAL_CUTOFF_YEAR,
    SECTORS,
} from "@/lib/risk-map-data";
import {
    getAvailableRiskScenarios,
    getAvailableYearInSubSector,
    getRiskLayers,
    getRiskMarkazSummaries,
    getRootSectors,
    ROOT_SECTORS_QUERY_KEY,
} from "@/lib/api/risk-rasters";

const RiskLeafletMap = dynamic(
    () => import("@/components/risk-map-components/RiskLeafletMap").then((module) => module.RiskLeafletMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-[#e8eee5]" />},
);

const initialFilters: Record<string, string | null> = Object.fromEntries(FILTERS.map((filter) => [filter.id, ""]));

export function ProfileRiskMap({shapes, governorateCode}: {shapes?: MarkazFeatureCollection; governorateCode: string}) {
    const {t} = useLocale();
    const sectorsQuery = useQuery({
        queryKey: ROOT_SECTORS_QUERY_KEY,
        queryFn: ({signal}) => getRootSectors(signal),
        staleTime: Infinity,
        gcTime: Infinity,
    });
    const [filters, setFilters] = useState<Record<string, string | null>>(initialFilters);
    const [selectedSector, setSelectedSector] = useState<SectorOption | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const yearsQuery = useQuery({
        queryKey: ["risk-map", "subsector-years", selectedSector?.apiId],
        queryFn: async ({signal}) => {
            if (selectedSector?.apiId === undefined) throw new Error("Select a sub-sector before loading available years.");
            const response = await getAvailableYearInSubSector(selectedSector.apiId, signal);
            if (!Array.isArray(response?.years)) throw new Error("Available years response is missing a years array.");
            return response;
        },
        enabled: selectedSector?.apiId !== undefined,
        staleTime: Infinity,
    });

    const selectedYear = filters.year ? Number(filters.year) : undefined;
    const isHistoricalYear = selectedYear !== undefined && selectedYear < HISTORICAL_CUTOFF_YEAR;
    const hasScenarioFilters = selectedSector?.apiId !== undefined && selectedSector.rootApiId !== undefined &&
        selectedSector.apiId !== selectedSector.rootApiId && selectedYear !== undefined && !isHistoricalYear;
    const scenariosQuery = useQuery({
        queryKey: ["risk-map", "available-scenarios", selectedSector?.rootApiId ?? selectedSector?.apiId, selectedSector?.apiId, selectedYear],
        queryFn: async ({signal}) => {
            const sectorId = selectedSector?.rootApiId;
            const subsectorId = selectedSector?.apiId;
            if (sectorId === undefined || subsectorId === undefined || subsectorId === sectorId || selectedYear === undefined || isHistoricalYear) {
                throw new Error("Select a subsector and year before loading available scenarios.");
            }
            const response = await getAvailableRiskScenarios({sector_id: sectorId, subsector_id: subsectorId, year: selectedYear}, signal);
            if (!Array.isArray(response?.scenarios)) throw new Error("Available scenarios response is missing a scenarios array.");
            return response;
        },
        enabled: hasScenarioFilters,
        staleTime: Infinity,
    });
    const layersMutation = useMutation({
        mutationFn: async (params: RiskLayersParams) => {
            const response = await getRiskLayers(params);
            if (!Array.isArray(response?.layers)) throw new Error("Risk layers response is missing a layers array.");
            return response;
        },
    });

    const sectors = Array.isArray(sectorsQuery.data?.sectors) && sectorsQuery.data.sectors.length > 0
        ? sectorsQuery.data.sectors.map((sector) => ({
            id: sector.code,
            label: sector.name_en.split(" ")[1] === "hierarchy" ? sector.name_en.split(" ")[0] : sector.name_en.split(" ").slice(0, 2).join(" "),
            apiId: sector.id,
            rootApiId: sector.id,
        }))
        : SECTORS;
    const scenarioOptions = [...new Set(scenariosQuery.data?.scenarios ?? [])]
        .sort((a, b) => a.localeCompare(b)).map((scenario) => ({value: scenario, label: scenario}));
    const filterConfigs = useMemo<FilterConfig[]>(() => FILTERS.flatMap((filter) => {
        if (filter.id === "scenario" && isHistoricalYear) return [];
        if (filter.id === "scenario") return [{
            ...filter,
            label: scenariosQuery.isFetching ? "Scenario (loading...)" : scenariosQuery.isSuccess && !scenarioOptions.length ? "No scenarios available" : filter.label,
            disabled: !hasScenarioFilters || scenariosQuery.isFetching || scenariosQuery.isError || (scenariosQuery.isSuccess && !scenarioOptions.length),
            options: scenarioOptions,
        }];
        return [{
            ...filter,
            label: yearsQuery.isFetching ? "Year (loading...)" : yearsQuery.isSuccess && !yearsQuery.data.years.length ? "No years available" : filter.label,
            disabled: selectedSector?.apiId === undefined || yearsQuery.isFetching || yearsQuery.isError || (yearsQuery.isSuccess && !yearsQuery.data.years.length),
            options: yearsQuery.data?.years.map((year) => ({value: String(year), label: String(year)})) ?? [],
        }];
    }), [hasScenarioFilters, isHistoricalYear, scenarioOptions, scenariosQuery.isError, scenariosQuery.isFetching, scenariosQuery.isSuccess, selectedSector?.apiId, yearsQuery.data, yearsQuery.isError, yearsQuery.isFetching, yearsQuery.isSuccess]);

    const onFilterChange = (id: string, value: string) => setFilters((previous) => {
        if (id !== "year") return {...previous, [id]: value};
        const year = value ? Number(value) : undefined;
        return {...previous, year: value, scenario: year !== undefined && year < HISTORICAL_CUTOFF_YEAR ? "historical" : ""};
    });
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!selectedSector) return setSubmitError("Select a sector or sub-sector before updating the map.");
        const year = filters.year ? Number(filters.year) : undefined;
        if (year !== undefined && !Number.isInteger(year)) return setSubmitError("Select a valid year.");
        if (selectedSector.apiId === undefined) return setSubmitError("The selected sector is missing its API ID. Reload sectors and try again.");
        const rootApiId = selectedSector.rootApiId ?? selectedSector.apiId;
        const isRootSector = rootApiId === selectedSector.apiId;
        const scenario = year !== undefined && year < HISTORICAL_CUTOFF_YEAR ? "historical" : filters.scenario?.trim();
        const params: RiskLayersParams = {sector_id: rootApiId, subsector_id: isRootSector ? undefined : selectedSector.apiId, year, ...(scenario ? {scenario} : {}), limit: 20};
        setSubmitError(null);
        layersMutation.mutate(params);
    };
    const displayedLayers = layersMutation.data?.layers ?? [];
    const displayedLayer = displayedLayers[displayedLayers.length - 1];
    const markazSummariesQuery = useQuery({
        queryKey: ["risk-map", "markaz-summaries", displayedLayer?.id, governorateCode],
        queryFn: ({signal}) => {
            if (!displayedLayer) throw new Error("Select a risk layer before loading Markaz averages.");
            return getRiskMarkazSummaries(displayedLayer.id, governorateCode, signal);
        },
        enabled: displayedLayer !== undefined && governorateCode.length > 0,
        staleTime: Infinity,
    });

    return (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <section className="min-w-0" aria-label={t("Risk map with Markaz boundaries")}>
                <div className="relative isolate aspect-800/555 w-full overflow-hidden rounded-2xl bg-[#e8eee5]">
                    <RiskLeafletMap
                        layers={displayedLayer ? [displayedLayer] : []}
                        basemaps={["osm"]}
                        showBlack={false}
                        showPng
                        markazShapes={shapes}
                        markazRiskSummaries={markazSummariesQuery.data?.results}
                    />
                    {layersMutation.isPending && <div className="absolute inset-0 z-[1000] grid place-items-center bg-white/45 text-sm" role="status">{t("Loading risk layers…")}</div>}
                    {!layersMutation.isPending && layersMutation.data && displayedLayers.length === 0 && <div className="absolute inset-x-3 bottom-4 z-[1000] rounded-lg bg-white/90 px-4 py-2 text-sm shadow">{t("No risk layers match these filters.")}</div>}
                    {!layersMutation.data && <div className="absolute inset-x-3 bottom-4 z-[1000] rounded-lg bg-white/90 px-4 py-2 text-sm shadow">{t("Select risk filters and update to view layers.")}</div>}
                </div>
                <p className="mt-2 text-xs text-gray-600">{t("Each Markaz is colored by the average valid raster pixel value inside its boundary.")}</p>
                {layersMutation.isError && <ErrorNotice error={layersMutation.error} onRetry={() => layersMutation.variables && layersMutation.mutate(layersMutation.variables)} />}
                {markazSummariesQuery.isFetching && <p className="text-xs text-gray-600" role="status">{t("Calculating Markaz risk averages…")}</p>}
                {markazSummariesQuery.isSuccess && markazSummariesQuery.data.results.length > 0 && markazSummariesQuery.data.results.every((summary) => summary.pixel_count === 0) && (
                    <p className="rounded-lg bg-white/90 px-4 py-3 text-sm text-gray-700" role="status">
                        {t("This risk layer has no raster coverage inside the selected governorate.")}
                    </p>
                )}
                {markazSummariesQuery.isError && <ErrorNotice error={markazSummariesQuery.error} onRetry={() => void markazSummariesQuery.refetch()} />}
            </section>
            <aside className="grid min-w-0 content-start gap-5">
                <ProfileCard title="Risk filters" variant="info" className="gap-4 px-5 py-6">
                    <form onSubmit={onSubmit} className="grid gap-4">
                        <SectorFilter
                            sectors={sectors}
                            selected={selectedSector?.id ?? null}
                            onChange={(sector) => {
                                setSelectedSector(sector);
                                setSubmitError(null);
                                layersMutation.reset();
                                setFilters((previous) => ({...previous, year: "", scenario: ""}));
                            }}
                        />
                        {filterConfigs.map((filter) => (
                            <FilterSelect
                                key={filter.id}
                                {...filter}
                                options={filter.options ?? []}
                                value={filters[filter.id] ?? ""}
                                onValueChange={onFilterChange}
                            />
                        ))}
                        {isHistoricalYear && <p className="text-xs text-gray-700">{t("Scenario")}: {t("Historical")} ({t("not applicable")})</p>}
                        {submitError && <p role="alert" className="text-sm text-red-800">{submitError}</p>}
                        {(sectorsQuery.isError || yearsQuery.isError || (scenariosQuery.isError && !isHistoricalYear)) && (
                            <ErrorNotice error={sectorsQuery.error ?? yearsQuery.error ?? scenariosQuery.error} onRetry={() => {
                                if (sectorsQuery.isError) void sectorsQuery.refetch();
                                if (yearsQuery.isError) void yearsQuery.refetch();
                                if (scenariosQuery.isError) void scenariosQuery.refetch();
                            }} />
                        )}
                        <button type="submit" className="min-h-10 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800">{t("Update risk map")}</button>
                    </form>
                </ProfileCard>
                {displayedLayer && <MapLegend title={getRiskLayerLegendTitle(displayedLayer)} items={getRiskLayerLegend(displayedLayer)} />}
            </aside>
        </div>
    );
}
