"use client";
import {useState, useEffect, useMemo, type FormEvent} from "react";
import dynamic from "next/dynamic";
import {useMutation} from "@tanstack/react-query";
import {Download} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import {LayerPicker} from "@/components/climate-map-components/LayerPicker";
import {downloadExport} from "@/lib/api";
import {useFutureScenarios, useGeography, useMapPoints, useGovernorateShapes} from "@/hooks/use-climate-map";
import {useProfileReference} from "@/hooks/use-climate-profile";
import {
    DEFAULT_LAYERS,
    MAP_LAYERS,
    applyFilterChange,
    basemapsFor,
    buildFilterConfigs,
    buildScale,
    defaultFilters,
    toExportParams,
    toMapPoints,
    toMapQuery,
    type MapFilters,
    type MapLayer,
    type MapQuery,
} from "@/lib/mappers/climate-map";

const ClimateMap = dynamic(
    () => import("@/components/climate-map-components/ClimateMap").then((m) => m.ClimateMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-white/60" />}
)

export default function InteractiveClimateMap() {
    const reference = useProfileReference();
    const scenarios = useFutureScenarios();
    const geo = useGeography();
    const shapes = useGovernorateShapes();
    const combos = useMemo(() => scenarios.data ?? [], [scenarios.data]);

    const [filters, setFilters] = useState<MapFilters | null>(null);
    const [layers, setLayers] = useState<MapLayer[]>(DEFAULT_LAYERS);
    const [submitted, setSubmitted] = useState<MapQuery | null>(null);

    useEffect(() => {
        if (!reference.data || !scenarios.data || filters) return;
        const defaults = defaultFilters(reference.data, scenarios.data);
        queueMicrotask(() => {
            setFilters(defaults);
            setSubmitted(toMapQuery(defaults, scenarios.data));
        });
    }, [reference.data, scenarios.data, filters])

    const showGovernorates = layers.includes("governorates");
    const showProtected = layers.includes("protected");

    const govQuery = useMemo<MapQuery | null>(
        () => (submitted && showGovernorates ? {...submitted, geography: "governorate"} : null),
        [submitted, showGovernorates]
    );
    const areaQuery = useMemo<MapQuery | null>(
        () => (submitted && showProtected ? {...submitted, geography: "protected_area"} : null),
        [submitted, showProtected]
    );
    const govMap = useMapPoints(govQuery);
    const areaMap = useMapPoints(areaQuery);

    // `keepPreviousData` can leave stale data on a disabled query, so gate on the query itself.
    const points = useMemo(
        () => [
            ...(govQuery ? toMapPoints(govMap.data, geo.coords.governorate, "governorate") : []),
            ...(areaQuery ? toMapPoints(areaMap.data, geo.coords.protected_area, "protected_area") : []),
        ],
        [govQuery, areaQuery, govMap.data, areaMap.data, geo.coords]
    );
    const unit = points[0]?.unit ?? "";
    const scale = useMemo(() => buildScale(points.map((p) => p.value), unit), [points, unit]);

    const hasDataLayer = showGovernorates || showProtected;
    const isFetching = (!!govQuery && govMap.isFetching) || (!!areaQuery && areaMap.isFetching);
    const isSettled = (!govQuery || govMap.isSuccess) && (!areaQuery || areaMap.isSuccess);
    const loadError =
        reference.error ??
        scenarios.error ??
        geo.error ??
        (govQuery ? govMap.error : null) ??
        (areaQuery ? areaMap.error : null);

    const retry = () => {
        if (govQuery) govMap.refetch().then();
        if (areaQuery) areaMap.refetch().then();
        if (reference.isError) reference.refetch().then();
        if (scenarios.isError) scenarios.refetch().then();
    };

    const filterConfigs = useMemo(
        () => (filters ? buildFilterConfigs(filters, reference.data, combos) : []),
        [filters, reference.data, combos]
    );

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prev) => (prev ? applyFilterChange(prev, id, value ?? "", reference.data) : prev));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (filters) setSubmitted(toMapQuery(filters, combos));
    };

    const exportQuery = govQuery ?? areaQuery;
    const exportParams = exportQuery ? toExportParams(exportQuery) : null;
    const exportData = useMutation({
        mutationFn: () => downloadExport("csv", exportParams ?? undefined),
    });

    const focusCode =
        showGovernorates && filters && filters.governorate !== "all" ? filters.governorate : undefined;

    return (
        <main className="mx-auto w-full min-w-0 max-w-350">
            <PageHeader
                title="Interactive Climate Map"
                subtitle="27 Gov | 17 Risk Layers | 10 Sectors"
                action={
                    <ActionButton
                        variant="outline"
                        icon={Download}
                        className="w-fit"
                        disabled={!exportParams || exportData.isPending}
                        onClick={() => exportData.mutate()}
                    >
                        Export
                    </ActionButton>
                }
            />
            <FilterBar
                filters={filterConfigs}
                values={filters ?? ({} as Record<string, string>)}
                onChange={handleFilterChange}
                onSubmit={handleSubmit}
            />

            {loadError && <ErrorNotice error={loadError} onRetry={retry} />}
            {exportData.isError && <ErrorNotice error={exportData.error} />}

            <div className="mt-8 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8">
                <section className="min-w-0 flex-1" aria-label={"Climate Map"}>
                    <div className="relative isolate aspect-800/555 min-h-80 w-full overflow-hidden rounded-2xl bg-white/60">
                        <ClimateMap
                            points={points}
                            colorFor={scale.colorFor}
                            basemaps={basemapsFor(layers)}
                            shapes={shapes.data}
                            focusCode={focusCode}
                        />
                        {isFetching && (
                            <div className="absolute right-3 top-3 z-1000 rounded-full bg-white/90 px-3 py-1 text-xs shadow">
                                Loading...
                            </div>
                        )}
                        {!hasDataLayer && (
                            <div className="absolute inset-x-0 top-3 z-1000 mx-auto w-fit max-w-[90%] rounded-fu;; bg-white/90 px-4 [y-1.5 text-center text-xs shadow">
                                Tick &quot;Governorate Data&quot; or &quot;Natural Protected Areas&quot; to see data on the map.
                            </div>
                        )}
                        {hasDataLayer && isSettled && !isFetching && points.length === 0 && (
                            <div className="absolute inset-x-0 top-3 z-1000 mx-auto w-fit rounded-full bg-white/90 px-4 py-1.5 text-xs shadow">
                                No data for these filters.
                            </div>
                        )}
                    </div>
                </section>
                <aside className="grid gap-6 md:grid-cols-2 xl:w-83.75 xl:shrink-0 xl:grid-cols-1">
                    <LayerPicker layers={MAP_LAYERS} value={layers} onValueChange={setLayers} />
                    <MapLegend items={scale.legend} />
                </aside>
            </div>
        </main>
    );
}