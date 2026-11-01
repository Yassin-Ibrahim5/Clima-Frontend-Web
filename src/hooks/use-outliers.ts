import {keepPreviousData, useQuery} from "@tanstack/react-query";
import {getFutureSeries} from "@/lib/api/outliers";
import type {FutureObservationParams} from "@/lib/api/types";

/** Pass `null` to keep the request idle until the user has submitted the form. */
export function useFutureSeries(params: FutureObservationParams | null) {
    return useQuery({
        queryKey: ["outliers", "future-series", params],
        queryFn: ({signal}) => getFutureSeries(params as FutureObservationParams, signal),
        enabled: params !== null,
        placeholderData: keepPreviousData,
    });
}
