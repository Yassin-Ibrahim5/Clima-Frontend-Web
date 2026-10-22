import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {compareClimate, getCompareOptions, type CompareRequest} from "@/lib/api";

export const comparisonKeys = {
    options: ["comparison", "options"] as const,
    compare: (body: CompareRequest | null) => ["comparison", "compare", body] as const,
};

export function useCompareOptions() {
    return useQuery({
        queryKey: comparisonKeys.options,
        queryFn: ({signal}) => getCompareOptions(signal),
        staleTime: Infinity,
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
