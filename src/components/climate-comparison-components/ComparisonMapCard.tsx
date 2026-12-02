"use client";

import dynamic from "next/dynamic";
import {useMemo, useState} from "react";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {PanelCard} from "@/components/shared-components/ChartCard";
import {useLocale} from "@/components/shared-components/locale-provider";
import {useGeography, useGovernorateShapes} from "@/hooks/use-climate-map";
import type {CompareResponse, GeographyType} from "@/lib/api";
import {buildScale, type Basemap, type CoordsLookup, type MapPoint} from "@/lib/mappers/climate-map";

const ClimateMap = dynamic(
    () => import("@/components/climate-map-components/ClimateMap").then((module) => module.ClimateMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-white/60" />}
);

type ComparisonSideResult = CompareResponse["sides"][number];
type MapGeographyType = Extract<GeographyType, "governorate" | "protected_area">;

function mapGeographyType(side?: ComparisonSideResult): MapGeographyType | null {
    const type = side?.geography?.type ?? side?.geography_type ?? "governorate";
    return type === "governorate" || type === "protected_area" ? type : null;
}

function toLocationPoints(
    side: ComparisonSideResult | undefined,
    coords: CoordsLookup,
    locale: string,
    unit: string
): MapPoint[] {
    const geographyType = mapGeographyType(side);
    if (!side || !geographyType) return [];

    return (side.location_values ?? []).flatMap((item) => {
        const position = coords[geographyType].get(item.code);
        if (!position) return [];
        return [{
            geography: geographyType,
            code: item.code,
            name: locale === "ar" ? item.name_ar : item.name_en,
            lat: position[0],
            lon: position[1],
            value: item.average,
            unit,
        }];
    });
}

export function ComparisonMapCard({data}: {data: CompareResponse}) {
    const {t, locale} = useLocale();
    const geography = useGeography();
    const shapes = useGovernorateShapes();
    const [requestedSideIndex, setRequestedSideIndex] = useState(() =>
        data.baseline_index === 0 ? 1 : 0
    );

    const locationSides = useMemo(
        () => data.sides
            .map((side, index) => ({side, index}))
            .filter(({side}) => mapGeographyType(side) !== null),
        [data.sides]
    );
    const baseline = data.sides[data.baseline_index];
    const comparisonSides = locationSides.filter(({index}) => index !== data.baseline_index);
    const activeSideOption = comparisonSides.find(({index}) => index === requestedSideIndex) ?? comparisonSides[0];
    const selectedSideIndex = activeSideOption?.index ?? -1;
    const selected = selectedSideIndex >= 0 ? data.sides[selectedSideIndex] : undefined;

    const baselinePoints = useMemo(
        () => toLocationPoints(baseline, geography.coords, locale, data.variable.unit || ""),
        [baseline, data.variable.unit, geography.coords, locale]
    );
    const selectedPoints = useMemo(
        () => toLocationPoints(selected, geography.coords, locale, data.variable.unit || ""),
        [data.variable.unit, geography.coords, locale, selected]
    );
    const mappedPoints = [...baselinePoints, ...selectedPoints];
    const scale = useMemo(
        () => buildScale(mappedPoints.map((point) => point.value), data.variable.unit || ""),
        [data.variable.unit, mappedPoints]
    );

    const loadingMapData = geography.isPending || shapes.isPending;
    const baselineFocus = baseline?.geography_type === "governorate"
        ? baseline.geography_code || undefined
        : undefined;
    const selectedFocus = selected?.geography_type === "governorate"
        ? selected.geography_code || undefined
        : undefined;
    const renderMap = (points: MapPoint[], focusCode?: string) => (
        <div className="relative isolate aspect-800/555 min-h-64 overflow-hidden rounded-2xl bg-black">
            <ClimateMap
                points={points}
                colorFor={scale.colorFor}
                basemaps={["osm"] as Basemap[]}
                hasVisibleLayers
                shapes={shapes.data}
                focusCode={focusCode}
            />
            {loadingMapData && (
                <div className="absolute left-3 top-3 z-1000 rounded-full bg-white/90 px-3 py-1 text-xs shadow">
                    {t("Loading map…")}
                </div>
            )}
            {!loadingMapData && points.length === 0 && (
                <div className="absolute inset-x-3 top-3 z-1000 mx-auto w-fit max-w-[90%] rounded-full bg-white/95 px-4 py-2 text-center text-xs text-gray-700 shadow">
                    {t("No location values are available for this map.")}
                </div>
            )}
        </div>
    );

    return (
        <PanelCard title="Comparison Map" className="gap-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <label className="flex min-w-64 flex-col gap-1.5 text-xs font-medium text-gray-700">
                    {t("Comparison side")}
                    <select
                        value={activeSideOption?.index ?? ""}
                        onChange={(event) => setRequestedSideIndex(Number(event.currentTarget.value))}
                        disabled={comparisonSides.length === 0}
                        className="h-10 rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                    >
                        {comparisonSides.map(({side, index}) => (
                            <option key={index} value={index}>{side.label || `${t("Side")} ${index + 1}`}</option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
                <div className="grid gap-4 md:grid-cols-2">
                    <section className="min-w-0 space-y-2" aria-label={t("Baseline map")}>
                        <h3 className="text-sm font-semibold text-gray-900">
                            {t("Baseline")}: {baseline?.label ?? "—"}
                        </h3>
                        {renderMap(baselinePoints, baselineFocus)}
                    </section>
                    <section className="min-w-0 space-y-2" aria-label={t("Comparison side map")}>
                        <h3 className="text-sm font-semibold text-gray-900">
                            {selected?.label ?? t("Select a comparison side")}
                        </h3>
                        {renderMap(selectedPoints, selectedFocus)}
                    </section>
                </div>
                <MapLegend title="Climate Metric Legend" items={scale.legend} />
            </div>
            <p className="text-xs text-gray-500">
                {t("Both maps use the same color scale so their values can be compared directly.")}
            </p>
        </PanelCard>
    );
}
