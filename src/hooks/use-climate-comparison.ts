import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {
    compareClimate,
    getCompareGeographies,
    getCompareOptions,
    type CompareGeographiesParams,
    type CompareRequest,
} from "@/lib/api";

export const comparisonKeys = {
    options: ["comparison", "options"] as const,
    geographies: (params: CompareGeographiesParams | null) => ["comparison", "geographies", params] as const,
    compare: (body: CompareRequest | null) => ["comparison", "compare", body] as const,
};

export function useCompareOptions() {
    return useQuery({
        queryKey: comparisonKeys.options,
        queryFn: ({signal}) => getCompareOptions(signal),
        staleTime: Infinity,
    });
}

export function useCompareGeographies(params: CompareGeographiesParams | null) {
    return useQuery({
        queryKey: comparisonKeys.geographies(params),
        queryFn: ({signal}) => getCompareGeographies(params as CompareGeographiesParams, signal),
        enabled: params !== null,
        staleTime: 5 * 60 * 1000,
    });
}

export function useClimateCompare(body: CompareRequest | null) {
    return useQuery({
        queryKey: comparisonKeys.compare(body),
        queryFn: ({signal}) => compareClimate(body as CompareRequest, signal),
        enabled: body !== null,
        placeholderData: keepPreviousData,
    });
}
