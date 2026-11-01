import { useQuery } from "@tanstack/react-query";
import { getMarkazClimatePeriodMap, getMarkazGeoJSON } from "@/lib/api/maps";
import type { MarkazClimatePeriodParams } from "@/lib/api/types/maps";

export const markazClimateKeys = {
    shapes: (governorate: string) => ["markaz", "geojson", governorate] as const,
    period: (params: MarkazClimatePeriodParams | null) => ["markaz", "period-map", params] as const,
};

export function useMarkazShapes(governorate: string) {
    return useQuery({
        queryKey: markazClimateKeys.shapes(governorate),
        queryFn: ({signal}) => getMarkazGeoJSON(governorate, signal),
        enabled: !!governorate,
        staleTime: 60 * 60 * 1000,
    });
}

export function useMarkazClimatePeriod(params: MarkazClimatePeriodParams | null) {
    return useQuery({
        queryKey: markazClimateKeys.period(params),
        queryFn: ({signal}) => getMarkazClimatePeriodMap(params as MarkazClimatePeriodParams, signal),
        enabled: params !== null,
        staleTime: 5 * 60 * 1000,
    });
}
