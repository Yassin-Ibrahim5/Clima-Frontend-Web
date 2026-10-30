import {useMemo} from "react";
import {useQuery} from "@tanstack/react-query";
import {
    getFutureClimateMap,
    getClimateMapFilters,
    getFutureHeatDaysMap,
    getFutureScenarios,
    getGovernorates,
    getLatestClimateMap,
    getLatestProtectedAreaClimateMap,
    getProtectedAreas,
} from "@/lib/api";
import type {ClimateMapCascadeParams} from "@/lib/api";
import {
    type CoordsLookup, type GovernorateShapes,
    type MapQuery,
    type RawPoint,
    toCoordsMap,
    toFutureMapParams,
    toHeatParams,
    toHistoricalMapParams
} from "@/lib/mappers/climate-map";

export const mapKeys = {
    shapes: ["geo", "governorate-shapes"] as const,
    scenarios: ["map", "future-scenarios"] as const,
    cascade: (params: ClimateMapCascadeParams) => ["map", "climate-filters", params] as const,
    governorates: ["geo", "governorates"] as const,
    protectedAreas: ["geo", "protected-areas"] as const,
    points: (q: MapQuery | null) => ["map", "points", q] as const,
};

export function useFutureScenarios() {
    return useQuery({
        queryKey: mapKeys.scenarios,
        queryFn: ({signal}) => getFutureScenarios(signal),
        staleTime: Infinity,
    });
}

export function useClimateMapFilters(
    params: ClimateMapCascadeParams,
    enabled: boolean
) {
    return useQuery({
        queryKey: mapKeys.cascade(params),
        queryFn: ({signal}) => getClimateMapFilters(params, signal),
        enabled,
        staleTime: 0,
    });
}

export function useGeography() {
    const governorates = useQuery({
        queryKey: mapKeys.governorates,
        queryFn: ({signal}) => getGovernorates(signal),
        staleTime: Infinity,
    });
    const protectedAreas = useQuery({
        queryKey: mapKeys.protectedAreas,
        queryFn: ({signal}) => getProtectedAreas(signal),
        staleTime: Infinity,
    });

    const coords = useMemo<CoordsLookup>(
        () => ({
            governorate: toCoordsMap(governorates.data),
            protected_area: toCoordsMap(protectedAreas.data),
        }),
        [governorates.data, protectedAreas.data]
    );

    return {
        coords,
        isPending: governorates.isPending || protectedAreas.isPending,
        error: governorates.error ?? protectedAreas.error,
    };
}

async function fetchMapPoints(q: MapQuery, signal?: AbortSignal): Promise<RawPoint[]> {
    switch (q.dataType) {
        case "historical":
            return q.geography === "protected_area"
                ? getLatestProtectedAreaClimateMap(toHistoricalMapParams(q), signal)
                : getLatestClimateMap(toHistoricalMapParams(q), signal);
        case "future":
            return getFutureClimateMap(toFutureMapParams(q), signal);
        case "heat":
            return getFutureHeatDaysMap(toHeatParams(q), signal);
    }
}

export function useMapPoints(query: MapQuery | null) {
    return useQuery({
        queryKey: mapKeys.points(query),
        queryFn: ({signal}) => query ? fetchMapPoints(query, signal) : [],
        enabled: query !== null,
    });
}

// Governorate boundaries, served as a static file from public/geo/egypt-governorates.geojson.
export function useGovernorateShapes() {
    return useQuery({
        queryKey: mapKeys.shapes,
        queryFn: async ({ signal }) => {
            const res = await fetch("/geo/egypt-governorates.geojson", { signal });
            if (!res.ok) throw new Error("Could not load governorate boundaries.");
            return (await res.json()) as GovernorateShapes;
        },
        staleTime: Infinity,
    });
}
