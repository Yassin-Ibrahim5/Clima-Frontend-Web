"use client";
import {useState, useMemo, type FormEvent} from "react";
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
import {useClimateMapFilters, useGeography, useMapPoints, useGovernorateShapes} from "@/hooks/use-climate-map";
import {
    DEFAULT_LAYERS,
    MAP_LAYERS,
    applyFilterChange,
    basemapsFor,
    buildFilterConfigs,
    buildScale,
    defaultFilters,
    hasCompleteCascadeSelection,
    toExportParams,
    toMapPoints,
    toMapQuery,
    toCascadeParams,
    type MapFilters,
    type MapLayer,
    type MapQuery,
} from "@/lib/mappers/climate-map";
import {useLocale} from "@/components/shared-components/locale-provider";

const ClimateMap = dynamic(
    () => import("@/components/climate-map-components/ClimateMap").then((m) => m.ClimateMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-white/60" />}
)

export default function InteractiveClimateMap() {
    const {t, locale} = useLocale();
    const geo = useGeography();
    const shapes = useGovernorateShapes();

    const [filters, setFilters] = useState<MapFilters>(() => defaultFilters());
    const [layers, setLayers] = useState<MapLayer[]>(DEFAULT_LAYERS);
    const [submitted, setSubmitted] = useState<MapQuery | null>(null);
    const [submitMessage, setSubmitMessage] = useState("");

    const cascadeParams = useMemo(() => toCascadeParams(filters), [filters]);
    const cascade = useClimateMapFilters(cascadeParams, true);
    const showGovernorates = layers.includes("governorates");
    const showProtected = layers.includes("protected");
    const hasDataLayer = showGovernorates || showProtected;

    const submittedIsHistorical = submitted?.dataType === "historical";
    const govQuery = useMemo<MapQuery | null>(() => (
        submitted && submittedIsHistorical && showGovernorates
            ? {...submitted, geography: "governorate"}
            : null
    ), [submitted, submittedIsHistorical, showGovernorates]);
    const areaQuery = useMemo<MapQuery | null>(() => (
        submitted && submittedIsHistorical && showProtected
            ? {...submitted, geography: "protected_area"}
            : null
    ), [submitted, submittedIsHistorical, showProtected]);
    const climateQuery = useMemo<MapQuery | null>(() => (
        submitted && !submittedIsHistorical && hasDataLayer
            ? {...submitted, geography: "governorate"}
            : null
    ), [submitted, submittedIsHistorical, hasDataLayer]);
    const govMap = useMapPoints(govQuery);
    const areaMap = useMapPoints(areaQuery);
    const climateMap = useMapPoints(climateQuery);

    const points = useMemo(() => {
        const historical = [
            ...(govQuery ? toMapPoints(govMap.data, geo.coords.governorate, "governorate", locale) : []),
            ...(areaQuery ? toMapPoints(areaMap.data, geo.coords.protected_area, "protected_area", locale) : []),
        ];
        const projected = climateQuery
            ? toMapPoints(climateMap.data, geo.coords, "governorate", locale).filter((point) =>
                point.geography === "governorate" ? showGovernorates : showProtected
            )
            : [];
        return [...historical, ...projected];
    }, [govQuery, areaQuery, climateQuery, govMap.data, areaMap.data, climateMap.data, geo.coords, showGovernorates, showProtected, locale]);
    const unit = points[0]?.unit ?? "";
    const scale = useMemo(() => buildScale(points.map((point) => point.value), unit, points[0]?.colors), [points, unit]);

    const isFetching = (!!govQuery && govMap.isFetching) || (!!areaQuery && areaMap.isFetching) || (!!climateQuery && climateMap.isFetching);
    const isSettled = (!govQuery || govMap.isSuccess) && (!areaQuery || areaMap.isSuccess) && (!climateQuery || climateMap.isSuccess);
    const loadError =
        cascade.error ??
        geo.error ??
        shapes.error ??
        (govQuery ? govMap.error : null) ??
        (areaQuery ? areaMap.error : null) ??
        (climateQuery ? climateMap.error : null);

    const retry = () => {
        if (govQuery) govMap.refetch().then();
        if (areaQuery) areaMap.refetch().then();
        if (climateQuery) climateMap.refetch().then();
        if (cascade.isError) cascade.refetch().then();
    };

    const filterCatalog = cascade.isFetching || cascade.isError ? undefined : cascade.data;
    const filterConfigs = useMemo(
        () => buildFilterConfigs(filters, filterCatalog, locale),
        [filters, filterCatalog, locale]
    );
    const displayFilters = useMemo(() => ({
        ...filters,
        modelName: filters.modelName || ((cascade.data?.options.models.length ?? 0) > 1 ? "all" : ""),
        ensembleMember: filters.ensembleMember || ((cascade.data?.options.ensemble_members.length ?? 0) > 1 ? "all" : ""),
    }), [filters, cascade.data]);
    const canSubmit = !cascade.isFetching && !cascade.isError && hasCompleteCascadeSelection(filters, cascade.data);

    const handleFilterChange = (id: string, value: string | null) => {
        setSubmitMessage("");
        setFilters((prev) => applyFilterChange(prev, id, value ?? ""));
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!canSubmit) {
            setSubmitMessage("Select each available filter before updating the map.");
            return;
        }
        setSubmitMessage("");
        setSubmitted(toMapQuery(filters, cascade.data));
    };

    const cascadeOptionsEmpty = cascade.isSuccess && cascade.data.options.variables.length === 0;
    const exportQuery = govQuery ?? areaQuery ?? (climateQuery
        ? {...climateQuery, geography: showGovernorates ? "governorate" : "protected_area"}
        : null);
    const exportParams = exportQuery ? toExportParams(exportQuery) : null;
    const exportData = useMutation({
        mutationFn: () => downloadExport("csv", exportParams ?? undefined),
    });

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
                values={displayFilters}
                onChange={handleFilterChange}
                onSubmit={handleSubmit}
                submitDisabled={!canSubmit}
            />

            {cascade.isPending && <p className="mt-3 text-sm text-gray-600" role="status">{t("Loading climate filters…")}</p>}
            {cascade.isFetching && !cascade.isPending && <p className="mt-3 text-sm text-gray-600" role="status">{t("Updating available climate filters…")}</p>}
            {cascadeOptionsEmpty && <p className="mt-3 text-sm text-gray-600" role="status">{t("No climate catalog options are available.")}</p>}
            {submitMessage && <p className="mt-3 text-sm text-amber-800" role="status">{submitMessage}</p>}

            {loadError && <ErrorNotice error={loadError} onRetry={retry} />}
            {exportData.isError && <ErrorNotice error={exportData.error} />}

            <div className="mt-8 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8">
                <section className="min-w-0 flex-1" aria-label={t("Climate Map")}>
                    <div className="relative isolate aspect-800/555 min-h-80 w-full overflow-hidden rounded-2xl bg-black">
                        <ClimateMap
                            points={points}
                            colorFor={scale.colorFor}
                            basemaps={basemapsFor(layers)}
                            hasVisibleLayers={layers.length > 0}
                            shapes={shapes.data}
                        />
                        {isFetching && (
                            <div className="absolute right-3 top-3 z-1000 rounded-full bg-white/90 px-3 py-1 text-xs shadow">
                                Loading...
                            </div>
                        )}
                        {layers.length > 0 && !hasDataLayer && (
                            <div className="absolute inset-x-0 top-3 z-1000 mx-auto w-fit max-w-[90%] rounded-full bg-white/90 px-4 py-1.5 text-center text-xs shadow">
                                Tick &quot;Governorate Data&quot; or &quot;Natural Protected Areas&quot; to see data on the map.
                            </div>
                        )}
                        {hasDataLayer && submitted && isSettled && !isFetching && points.length === 0 && (
                            <div className="absolute inset-x-0 top-3 z-1000 mx-auto w-fit rounded-full bg-white/90 px-4 py-1.5 text-xs shadow">
                                No data for these filters.
                            </div>
                        )}
                    </div>
                </section>
                <aside className="grid gap-6 md:grid-cols-2 xl:w-83.75 xl:shrink-0 xl:grid-cols-1">
                    <LayerPicker
                        layers={MAP_LAYERS}
                        value={layers}
                        onValueChange={setLayers}
                        allowEmpty
                    />
                    <MapLegend items={scale.legend} />
                </aside>
            </div>
        </main>
    );
}
