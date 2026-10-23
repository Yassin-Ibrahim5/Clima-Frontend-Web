import { useQuery } from "@tanstack/react-query";
import { getRiskLayers } from "@/lib/api";

/** All published risk layers (the API caps `limit` at 500). */
export function useRiskLayers() {
    return useQuery({
        queryKey: ["risk-layers", "all"],
        queryFn: ({ signal }) => getRiskLayers({ limit: 500 }, signal),
        staleTime: 5 * 60_000,
    });
}