"use client";

import type {MarkazFeatureCollection, Governorate} from "@/lib/api";
import type {SectorOption} from "@/lib/risk-map-data";
import {
    FILTERS,
    getCoastalSelection,
    getRiskLayerLegend,
    getRiskLayerLegendTitle,
    HISTORICAL_CUTOFF_YEAR,
    SECTORS,
} from "@/lib/risk-map-data";
import {useMutation, useQuery} from "@tanstack/react-query";
import {type FormEvent, useMemo, useState} from "react";
import dynamic from "next/dynamic";
import {Dialog} from "@base-ui/react/dialog";
import type {RiskLayersParams} from "@/lib/api";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ActionButton} from "@/components/shared-components/ActionButton";
import { GovernorateRiskOverview } from "@/components/risk-map-components/GovernorateRiskOverview";
import {Download, X} from "lucide-react";
import {FiltersPanel} from "@/components/risk-map-components/FiltersPanel";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {FilterSelect} from "@/components/shared-components/FilterSelect";
import {LayerPicker} from "@/components/climate-map-components/LayerPicker";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import type {Basemap} from "@/lib/geo/basemaps";
import type {CoastalStructureCollection} from "@/lib/geo/coastal-structures";
import type {FloodStructureCollection} from "@/lib/geo/flood-structures";
import {useLocale} from "@/components/shared-components/locale-provider";
import {getGovernorates} from "@/lib/api/geography";
import {useMarkazShapes} from "@/hooks/use-markaz-climate";
import {
    getAvailableYearInSubSector,
    getAvailableRiskScenarios,
    getRiskLayers,
    getRootSectors,
    ROOT_SECTORS_QUERY_KEY,
    getRiskGovernorateSummaries,
    getRiskMarkazSummaries,
    getRiskLayerPreviewUrl,
} from "@/lib/api/risk-rasters";

const ALL_EGYPT = "__all_egypt__";
const NO_MARKAZ = "__no_markaz__";
const ALL_EGYPT_CODES = new Set(["all", "all_egypt"]);

const RiskLeafletMap = dynamic(
    () =>
        import("@/components/risk-map-components/RiskLeafletMap").then(
            (module) => module.RiskLeafletMap,
        ),
    {
        ssr: false,
        loading: () => <div className="h-full w-full bg-[#e8eee5]"/>,
    },
);

const initialFilters: Record<string, string | null> = Object.fromEntries(
    FILTERS.map((filter) => [filter.id, ""]),
);

type RiskMapLayer = "osm" | "satellite" | "black" | "png" | "wave-structures" | "flood-structures";
const RISK_MAP_LAYERS: {id: RiskMapLayer; label: string}[] = [
    {id: "osm", label: "OpenStreetMap"},
    {id: "satellite", label: "Google Satellite"},
    {id: "black", label: "Black Background"},
    {id: "png", label: "Risk Raster (PNG)"},
    {id: "wave-structures", label: "Wave Coastal Structures"},
    {id: "flood-structures", label: "Flood Structures"},
];

export default function RiskMap() {
    const {t, locale} = useLocale();
    const governoratesQuery = useQuery<Governorate[]>({
        queryKey: ["geo", "governorates"],
        queryFn: ({signal}) => getGovernorates(signal),
        staleTime: Infinity,
    });
    const [selectedGovernorate, setSelectedGovernorate] = useState(ALL_EGYPT);
    const [selectedMarkaz, setSelectedMarkaz] = useState(NO_MARKAZ);
    const [activeMarkazCode, setActiveMarkazCode] = useState<string | null>(null);
    const selectedGovernorateCode = selectedGovernorate === ALL_EGYPT || ALL_EGYPT_CODES.has(selectedGovernorate.toLowerCase())
        ? ""
        : selectedGovernorate;
    const markazShapesQuery = useMarkazShapes(selectedGovernorateCode);
    const displayedGeographyShapes = useMemo<MarkazFeatureCollection | undefined>(() => {
        const shapes = markazShapesQuery.data;
        if (!selectedGovernorateCode || !shapes) return undefined;
        return selectedMarkaz && selectedMarkaz !== NO_MARKAZ
            ? {...shapes, features: shapes.features.filter((feature) => feature.properties.code === selectedMarkaz)}
            : shapes;
    }, [markazShapesQuery.data, selectedGovernorateCode, selectedMarkaz]);
    const sectorsQuery = useQuery({
        queryKey: ROOT_SECTORS_QUERY_KEY,
        queryFn: ({signal}) => getRootSectors(signal),
        staleTime: Infinity,
        gcTime: Infinity,
    });
    const [filters, setFilters] =
        useState<Record<string, string | null>>(initialFilters);

    const [selectedSector, setSelectedSector] = useState<SectorOption | null>(
        null,
    );
    const coastalSelection = getCoastalSelection(selectedSector);
    const visibleMapLayers = coastalSelection.isCoastal
        ? RISK_MAP_LAYERS
        : RISK_MAP_LAYERS.filter((layer) => !["wave-structures", "flood-structures"].includes(layer.id));
    const waveStructuresQuery = useQuery<CoastalStructureCollection>({
        queryKey: ["risk-map", "wave-coastal-structures", "mediterranean"],
        queryFn: async ({signal}) => {
            const response = await fetch(
                "/geo/coastal-structures-mediterranean.geojson",
                {signal},
            );
            if (!response.ok) {
                throw new Error("Could not load coastal structure points.");
            }
            return await response.json() as CoastalStructureCollection;
        },
        enabled: coastalSelection.isCoastal,
        staleTime: Infinity,
    });
    const floodStructuresQuery = useQuery<FloodStructureCollection>({
        queryKey: ["risk-map", "flood-structures", "mediterranean"],
        queryFn: async ({signal}) => {
            const response = await fetch(
                "/geo/flood-structures-mediterranean.geojson",
                {signal},
            );
            if (!response.ok) {
                throw new Error("Could not load flood structure points.");
            }
            return await response.json() as FloodStructureCollection;
        },
        enabled: coastalSelection.isCoastal,
        staleTime: Infinity,
    });
    const [mapLayers, setMapLayers] = useState<RiskMapLayer[]>([
        "osm", "png", "wave-structures", "flood-structures",
    ]);

    const yearsQuery = useQuery({
        queryKey: ["risk-map", "subsector-years", selectedSector?.apiId],
        queryFn: async ({signal}) => {
            if (selectedSector?.apiId === undefined) {
                throw new Error("Select a sub-sector before loading available years.");
            }
            const response = await getAvailableYearInSubSector(
                selectedSector.apiId,
                signal,
            );
            if (!Array.isArray(response?.years)) {
                throw new Error(
                    "Available years response is missing a years array.",
                );
            }
            return response;
        },
        enabled: selectedSector?.apiId !== undefined,
        staleTime: Infinity,
    });

    const selectedYear = filters.year ? Number(filters.year) : undefined;
    const isHistoricalYear =
        selectedYear !== undefined && selectedYear <= HISTORICAL_CUTOFF_YEAR;
    const hasScenarioFilters =
        selectedSector?.apiId !== undefined &&
        selectedSector.rootApiId !== undefined &&
        selectedSector.apiId !== selectedSector.rootApiId &&
        selectedYear !== undefined &&
        !isHistoricalYear;
    const scenariosQuery = useQuery({
        queryKey: [
            "risk-map",
            "available-scenarios",
            selectedSector?.rootApiId ?? selectedSector?.apiId,
            selectedSector?.apiId,
            selectedYear,
        ],
        queryFn: async ({signal}) => {
            const sectorId = selectedSector?.rootApiId;
            const subsectorId = selectedSector?.apiId;
            if (
                sectorId === undefined ||
                subsectorId === undefined ||
                subsectorId === sectorId ||
                selectedYear === undefined ||
                isHistoricalYear
            ) {
                throw new Error(
                    "Select a subsector and year before loading available scenarios.",
                );
            }

            const response = await getAvailableRiskScenarios(
                {
                    sector_id: sectorId,
                    subsector_id: subsectorId,
                    year: selectedYear,
                },
                signal,
            );
            if (!Array.isArray(response?.scenarios)) {
                throw new Error(
                    "Available scenarios response is missing a scenarios array.",
                );
            }
            return response;
        },
        enabled: hasScenarioFilters,
        staleTime: Infinity,
    });

    const layersMutation = useMutation({
        mutationFn: async (params: RiskLayersParams) => {
            const response = await getRiskLayers(params);
            if (!Array.isArray(response?.layers)) {
                throw new Error("Risk layers response is missing a layers array.");
            }
            return response;
        },
    });
    const [submitError, setSubmitError] = useState<string | null>(null);
    const sectors =
        Array.isArray(sectorsQuery.data?.sectors) &&
        sectorsQuery.data.sectors.length > 0
            ? sectorsQuery.data.sectors.map((sector) => ({
                id: sector.code,
                label:
                    sector.name_en.split(" ")[1] == "hierarchy"
                        ? sector.name_en.split(" ")[0]
                        : sector.name_en.split(" ")[0] +
                        " " +
                        sector.name_en.split(" ")[1],
                apiId: sector.id,
                rootApiId: sector.id,
            }))
            : SECTORS;
    const scenarioOptions = [
        ...new Set(scenariosQuery.data?.scenarios ?? []),
    ]
        .sort((a, b) => a.localeCompare(b))
        .map((scenario) => ({value: scenario, label: scenario}));
    const filterConfigs = FILTERS.flatMap((filter) => {
        if (filter.id === "scenario" && isHistoricalYear) return [];
        if (filter.id === "scenario") {
            return [
                {
                    ...filter,
                    label: scenariosQuery.isFetching
                        ? "Scenario (loading...)"
                        : scenariosQuery.isSuccess && scenarioOptions.length === 0
                            ? "No scenarios available"
                            : filter.label,
                    disabled:
                        !hasScenarioFilters ||
                        scenariosQuery.isFetching ||
                        scenariosQuery.isError ||
                        (scenariosQuery.isSuccess && scenarioOptions.length === 0),
                    options: scenarioOptions,
                },
            ];
        }
        if (filter.id !== "year") return [filter];

        return [
            {
                ...filter,
                label: yearsQuery.isFetching
                    ? "Year (loading...)"
                    : yearsQuery.isSuccess && yearsQuery.data.years.length === 0
                        ? "No years available"
                        : filter.label,
                disabled:
                    selectedSector?.apiId === undefined ||
                    yearsQuery.isFetching ||
                    yearsQuery.isError ||
                    (yearsQuery.isSuccess && yearsQuery.data.years.length === 0),
                options:
                    yearsQuery.data?.years.map((year) => ({
                        value: String(year),
                        label: String(year),
                    })) ?? [],
            },
        ];
    });

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prevFilters) => {
            if (id !== "year") {
                return {...prevFilters, [id]: value};
            }

            const year = value ? Number(value) : undefined;
            const historical = year !== undefined && year <= HISTORICAL_CUTOFF_YEAR;

            return {
                ...prevFilters,
                year: value,
                scenario: historical ? "historical" : "",
            };
        });
    };

    const handleGeographyChange = (id: string, value: string | null) => {
        if (id === "governorate") {
            setSelectedGovernorate(!value || ALL_EGYPT_CODES.has(value.toLowerCase()) ? ALL_EGYPT : value);
            setSelectedMarkaz(NO_MARKAZ);
            setActiveMarkazCode(null);
            return;
        }
        if (id === "markaz") setSelectedMarkaz(value ?? "");
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!selectedSector) {
            setSubmitError("Select a sector or sub-sector before updating the map.");
            return;
        }

        const year = filters.year ? Number(filters.year) : undefined;
        if (year !== undefined && !Number.isInteger(year)) {
            setSubmitError("Select a valid year.");
            return;
        }

        setSubmitError(null);
        if (selectedSector.apiId === undefined) {
            setSubmitError(
                "The selected sector is missing its API ID. Reload sectors and try again.",
            );
            return;
        }

        const rootApiId = selectedSector.rootApiId ?? selectedSector.apiId;
        const isRootSector = rootApiId === selectedSector.apiId;
        const scenario =
            year !== undefined && year <= HISTORICAL_CUTOFF_YEAR
                ? "historical"
                : filters.scenario?.trim();
        const params: RiskLayersParams = {
            sector_id: rootApiId,
            subsector_id: isRootSector ? undefined : selectedSector.apiId,
            year,
            ...(scenario ? {scenario} : {}),
            limit: 20,
        };
        layersMutation.mutate(params);
    };

    const displayedLayers = layersMutation.data?.layers ?? [];
    const displayedLayer = displayedLayers[displayedLayers.length - 1];
    const summariesQuery = useQuery({
  queryKey: [
    "risk-map",
    "governorate-summaries",
    displayedLayer?.id,
  ],
  queryFn: ({ signal }) =>
    getRiskGovernorateSummaries(displayedLayer!.id, signal),
  enabled: !!displayedLayer?.id,
  staleTime: 5 * 60 * 1000,
  
});
    const markazSummariesQuery = useQuery({
        queryKey: [
            "risk-map",
            "markaz-summaries",
            displayedLayer?.id,
            selectedGovernorateCode,
        ],
        queryFn: ({signal}) => getRiskMarkazSummaries(
            displayedLayer!.id,
            selectedGovernorateCode,
            signal,
        ),
        enabled: Boolean(displayedLayer?.id && selectedGovernorateCode),
        staleTime: 5 * 60 * 1000,
    });
    const activeMarkazShapes = useMemo<MarkazFeatureCollection | undefined>(() => {
        const shapes = markazShapesQuery.data;
        if (!activeMarkazCode || !shapes) return undefined;
        const feature = shapes.features.find(
            (item) => item.properties.code.toLowerCase() === activeMarkazCode.toLowerCase(),
        );
        return feature ? {...shapes, features: [feature]} : undefined;
    }, [activeMarkazCode, markazShapesQuery.data]);
    const markazPixelLayers = useMemo(
        () => displayedLayer ? [{
            ...displayedLayer,
            preview_url: getRiskLayerPreviewUrl(
                displayedLayer.id,
                undefined,
                {pixelDetail: true},
            ),
        }] : [],
        [displayedLayer],
    );
    const governorateOptions = [
        {value: ALL_EGYPT, label: "Whole Country (Egypt)"},
        ...(governoratesQuery.data ?? []).filter((governorate) => !ALL_EGYPT_CODES.has(governorate.code.toLowerCase())).map((governorate) => ({
            value: governorate.code,
            label: locale === "ar" ? governorate.name_ar : locale === "fr" ? governorate.name_fr || governorate.name_en : governorate.name_en,
        })),
    ];
    const markazOptions = [
        {value: NO_MARKAZ, label: "No Markaz"},
        ...(markazShapesQuery.data?.features ?? []).map((feature) => ({
            value: feature.properties.code,
            label: locale === "ar" ? feature.properties.name_ar : feature.properties.name_en,
        })),
    ];
    const geographyFilters = [
        {
            id: "governorate",
            label: governoratesQuery.isFetching ? "Geographical area (loading...)" : "Geographical area",
            options: governorateOptions,
            disabled: governoratesQuery.isPending || governoratesQuery.isError,
        },
        {
            id: "markaz",
            label: markazShapesQuery.isFetching ? "Markaz (loading...)" : "Markaz",
            options: markazOptions,
            disabled: !selectedGovernorateCode || markazShapesQuery.isPending || markazShapesQuery.isError || markazOptions.length === 0,
        },
    ];
    const activeMarkazName = activeMarkazShapes?.features[0]
        ? locale === "ar"
            ? activeMarkazShapes.features[0].properties.name_ar || activeMarkazShapes.features[0].properties.name_en
            : activeMarkazShapes.features[0].properties.name_en || activeMarkazShapes.features[0].properties.name_ar
        : activeMarkazCode ?? "";

    return (
        <main
            className={`mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-28 lg:pr-8 lg:pt-16`}
        >
            <PageHeader
                title={"Risk Map"}
                subtitle={
                    "Visualizes risks across governorates, highlighting areas to support informed planning and targeted adaptation measures."
                }
                action={
                    <ActionButton variant={"outline"} icon={Download} className={`w-fit`}>
                        Export
                    </ActionButton>
                }
            />

            {sectorsQuery.isError && (
                <ErrorNotice
                    error={sectorsQuery.error}
                    onRetry={() => {
                        void sectorsQuery.refetch();
                    }}
                />
            )}
            {yearsQuery.isError && (
                <ErrorNotice
                    error={yearsQuery.error}
                    onRetry={() => {
                        void yearsQuery.refetch();
                    }}
                />
            )}
            {scenariosQuery.isError && !isHistoricalYear && (
                <ErrorNotice
                    error={scenariosQuery.error}
                    onRetry={() => {
                        void scenariosQuery.refetch();
                    }}
                />
            )}
            {submitError && (
                <p className="mt-4 text-sm text-red-800" role="alert">
                    {submitError}
                </p>
            )}
            {layersMutation.isError && (
                <ErrorNotice
                    error={layersMutation.error}
                    onRetry={() => {
                        if (layersMutation.variables) {
                            layersMutation.mutate(layersMutation.variables);
                        }
                    }}
                />
            )}

            {governoratesQuery.isError && <ErrorNotice error={governoratesQuery.error} onRetry={() => void governoratesQuery.refetch()} />}
            {selectedGovernorateCode && markazShapesQuery.isError && <ErrorNotice error={markazShapesQuery.error} onRetry={() => void markazShapesQuery.refetch()} />}

            {sectorsQuery.isPending && (
                <p
                    className="mt-4 text-sm text-gray-700"
                    role="status"
                    aria-live="polite"
                >
                    Loading sectors
                </p>
            )}

            <div className="mt-10 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-11">
                <section className="min-w-0 flex-1" aria-label={`Risk Map`}>
                    <ProfileCard
                        variant="info"
                        title="Geographical Selection"
                        className="mb-5 gap-4 px-5 py-5 sm:px-6"
                        titleClassName="font-medium"
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Geographical filters">
                            {geographyFilters.map((filter) => (
                                <FilterSelect
                                    key={filter.id}
                                    {...filter}
                                    options={filter.options ?? []}
                                    value={filter.id === "governorate" ? selectedGovernorate : selectedMarkaz}
                                    onValueChange={handleGeographyChange}
                                    triggerClassName="text-sm"
                                />
                            ))}
                            {selectedGovernorateCode && markazShapesQuery.isSuccess && markazOptions.length === 0 && (
                                <p className="text-xs text-amber-800 sm:col-span-2" role="status">
                                    No Markaz boundary data is available for this governorate.
                                </p>
                            )}
                        </div>
                    </ProfileCard>
                    {layersMutation.data && (
                        <p className="mb-3 text-sm text-gray-800" role="status">
                            {layersMutation.data.count} risk layer
                            {layersMutation.data.count === 1 ? "" : "s"} found.
                        </p>
                    )}
                    {coastalSelection.isCoastal && (
                        <div
                            className="mb-3 rounded-xl border border-teal-900/15 bg-white/90 px-4 py-3 text-sm text-gray-800 shadow-sm"
                            role="status"
                            aria-live="polite"
                        >
                            {waveStructuresQuery.isError || floodStructuresQuery.isError ? (
                                <p>{t("Could not load Mediterranean vector structures.")}</p>
                            ) : waveStructuresQuery.isFetching || floodStructuresQuery.isFetching ? (
                                <p>{t("Loading vector structure points…")}</p>
                            ) : coastalSelection.sea === "red-sea" ? (
                                <p>{t("Neither supplied vector layer contains Red Sea structure records yet.")}</p>
                            ) : !mapLayers.includes("wave-structures") && !mapLayers.includes("flood-structures") ? (
                                <p>{t("Both vector structure layers are hidden. Turn on a structure layer to show it.")}</p>
                            ) : (
                                <>
                                    <p className="font-medium">
                                        {t("Visible vector records: {waveCount} wave structures and {floodCount} flood structures. Click a point for details.", {
                                            waveCount: mapLayers.includes("wave-structures")
                                                ? waveStructuresQuery.data?.features.length ?? 0
                                                : 0,
                                            floodCount: mapLayers.includes("flood-structures")
                                                ? floodStructuresQuery.data?.features.length ?? 0
                                                : 0,
                                        })}
                                    </p>
                                    <p className="mt-1 text-xs text-gray-600">
                                        {t("Each point marks a source structure midpoint. Click a point to see its data and animate its line; click the line to return to the point. Photos are not included in the supplied files.")}
                                    </p>
                                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                                        {mapLayers.includes("wave-structures") && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="size-2 rounded-full bg-[#0e7490]" aria-hidden="true" />
                                                {t("Wave Coastal Structures")}
                                            </span>
                                        )}
                                        {mapLayers.includes("flood-structures") && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <span className="size-2 rounded-full bg-[#d97706]" aria-hidden="true" />
                                                {t("Flood Structures")}
                                            </span>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                    <div className="relative isolate aspect-800/555 w-full overflow-hidden rounded-2xl bg-black">
                        <RiskLeafletMap
                            layers={displayedLayers}
                            markazShapes={displayedGeographyShapes}
                            markazRiskSummaries={markazSummariesQuery.data?.results}
                            selectedMarkazCode={selectedMarkaz === NO_MARKAZ ? undefined : selectedMarkaz}
                            arabicLabels={locale === "ar"}
                            onMarkazClick={setActiveMarkazCode}
                            basemaps={mapLayers.filter(
                                (layer): layer is Basemap => layer === "osm" || layer === "satellite",
                            )}
                            showBlack={mapLayers.includes("black")}
                            showPng={mapLayers.includes("png")}
                            showWaveStructures={coastalSelection.isCoastal && mapLayers.includes("wave-structures")}
                            showFloodStructures={coastalSelection.isCoastal && mapLayers.includes("flood-structures")}
                            coastalSea={coastalSelection.sea}
                            waveStructures={waveStructuresQuery.data}
                            floodStructures={floodStructuresQuery.data}
                        />
                        {selectedGovernorateCode && markazShapesQuery.isPending && (
                            <div className="pointer-events-none absolute inset-0 z-[1000] grid place-items-center bg-white/65 text-sm text-gray-800" role="status">
                                Loading selected area boundaries…
                            </div>
                        )}
                        {selectedGovernorateCode && markazShapesQuery.isError && (
                            <div className="pointer-events-none absolute inset-0 z-[1000] grid place-items-center bg-white/75 px-4 text-center text-sm text-red-800" role="alert">
                                Could not load this area’s boundaries, so the risk map is not filtered to the selected area.
                            </div>
                        )}
                        {selectedGovernorateCode && markazShapesQuery.isSuccess && displayedGeographyShapes?.features.length === 0 && (
                            <div className="pointer-events-none absolute inset-0 z-[1000] grid place-items-center bg-white/65 text-sm text-gray-800" role="status">
                                No boundary is available for this selected area.
                            </div>
                        )}
                        {layersMutation.isPending && (
                            <div
                                className="pointer-events-none absolute inset-0 z-[1000] grid place-items-center bg-white/45 text-sm text-gray-800"
                                role="status"
                            >
                                Loading risk layers…
                            </div>
                        )}
                        {mapLayers.length > 0 &&
                            !layersMutation.isPending &&
                            layersMutation.data?.layers.length === 0 && (
                                <div
                                    className="pointer-events-none absolute inset-x-0 bottom-4 z-[1000] mx-auto w-fit rounded-lg bg-white/90 px-4 py-2 text-sm text-gray-800 shadow">
                                    No risk layers match these filters.
                                </div>
                            )}
                        {mapLayers.length > 0 &&
                            !layersMutation.isPending &&
                            !layersMutation.data && (
                            <div
                                className="pointer-events-none absolute inset-x-0 bottom-4 z-[1000] mx-auto w-fit rounded-lg bg-white/90 px-4 py-2 text-sm text-gray-800 shadow">
                                Select filters and update to view risk layers.
                            </div>
                        )}
                    </div>
                    {mapLayers.includes("png") && layersMutation.data?.layers.some(
                        (layer) => !layer.leaflet_bounds,
                    ) && (
                        <p className="mt-2 text-sm text-amber-900" role="alert">
                            Some risk layers could not be positioned because their map bounds
                            are missing.
                        </p>
                    )}

                    {displayedLayer && selectedGovernorateCode && markazSummariesQuery.isFetching && (
                        <p className="mt-2 text-sm text-gray-600" role="status">
                            {t("Calculating Markaz risk averages…")}
                        </p>
                    )}
                    {displayedLayer && selectedGovernorateCode && markazSummariesQuery.isError && (
                        <ErrorNotice
                            error={markazSummariesQuery.error}
                            onRetry={() => void markazSummariesQuery.refetch()}
                        />
                    )}

                    {displayedLayer && (
    <>
        {summariesQuery.isLoading && (
            <p className="mt-8 text-sm text-gray-500">
                Loading governorate statistics...
            </p>
        )}

        {summariesQuery.isError && (
            <ErrorNotice error={summariesQuery.error} />
        )}

        {summariesQuery.data && (
            <GovernorateRiskOverview data={summariesQuery.data} />
        )}
    </>
)}
                </section>

                <aside className="grid min-w-0 gap-5 md:grid-cols-1 md:items-start xl:w-[22rem] xl:shrink-0">
                    <LayerPicker
                        title="Risk Map Layers"
                        layers={visibleMapLayers}
                        value={mapLayers}
                        onValueChange={(selectedLayers) => {
                            const visibleLayerIds = new Set(visibleMapLayers.map((layer) => layer.id));
                            setMapLayers((current) => [
                                ...selectedLayers,
                                ...current.filter((layer) => !visibleLayerIds.has(layer)),
                            ]);
                        }}
                        allowEmpty
                    />
                    {isHistoricalYear && (
                        <p className="rounded-xl border border-gray-500 bg-gray-50 px-4 py-3 text-sm text-gray-800">
                            Scenario: Historical (not applicable)
                        </p>
                    )}
                    <FiltersPanel
                        sectors={sectors}
                        selectedSector={selectedSector?.id ?? null}
                        onSectorChange={(sector) => {
                            setSelectedSector(sector);
                            setSubmitError(null);
                            layersMutation.reset();
                            setFilters((previous) => ({
                                ...previous,
                                year: "",
                                scenario: "",
                            }));
                        }}
                        filters={filterConfigs}
                        values={filters}
                        onFilterChange={handleFilterChange}
                        onSubmit={handleSubmit}
                    />
                    {mapLayers.includes("png") && displayedLayer && (
                        <MapLegend
                            title={getRiskLayerLegendTitle(displayedLayer)}
                            items={getRiskLayerLegend(displayedLayer)}
                        />
                    )}
                </aside>
            </div>
            <Dialog.Root
                open={activeMarkazCode !== null}
                onOpenChange={(open) => {
                    if (!open) setActiveMarkazCode(null);
                }}
            >
                <Dialog.Portal>
                    <Dialog.Backdrop className="fixed inset-0 z-[1100] bg-black/60" />
                    <Dialog.Popup className="fixed left-1/2 top-1/2 z-[1101] flex max-h-[92vh] w-[min(96vw,1100px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl outline-none sm:p-6">
                        <header className="flex items-start justify-between gap-4">
                            <div>
                                <Dialog.Title className="text-lg font-semibold text-gray-900">
                                    {locale === "ar" ? `بكسلات المخاطر — ${activeMarkazName}` : `Risk raster pixels — ${activeMarkazName}`}
                                </Dialog.Title>
                                <Dialog.Description className="mt-1 text-sm text-gray-600">
                                    {locale === "ar"
                                        ? "عرض بكسلات ملف TIFF داخل حدود المركز المحدد. متوسط المركز يظل ظاهرًا على الخريطة الرئيسية."
                                        : "TIFF raster pixels clipped to this Markaz boundary. The governorate map keeps showing each Markaz average."}
                                </Dialog.Description>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveMarkazCode(null)}
                                aria-label={locale === "ar" ? "إغلاق" : "Close"}
                                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                            >
                                <X className="size-5" aria-hidden="true" />
                            </button>
                        </header>
                        <div className="relative isolate h-[min(68vh,640px)] min-h-[280px] overflow-hidden rounded-xl bg-black">
                            <RiskLeafletMap
                                layers={markazPixelLayers}
                                markazShapes={activeMarkazShapes}
                                selectedMarkazCode={activeMarkazCode ?? undefined}
                                arabicLabels={locale === "ar"}
                                basemaps={["osm"]}
                                showBlack={false}
                                showPng={displayedLayer !== undefined}
                                rasterOpacity={1}
                            />
                            {!displayedLayer && (
                                <div className="pointer-events-none absolute inset-x-3 bottom-4 z-[1000] rounded-lg bg-white/90 px-4 py-2 text-sm text-gray-800 shadow" role="status">
                                    {locale === "ar"
                                        ? "اختر بيانات المخاطر واضغط تحديث لعرض البكسلات."
                                        : "Select and update risk filters to display raster pixels."}
                                </div>
                            )}
                        </div>
                        {displayedLayer && (
                            <MapLegend
                                title={getRiskLayerLegendTitle(displayedLayer)}
                                items={getRiskLayerLegend(displayedLayer)}
                            />
                        )}
                    </Dialog.Popup>
                </Dialog.Portal>
            </Dialog.Root>
        </main>
    );
}

