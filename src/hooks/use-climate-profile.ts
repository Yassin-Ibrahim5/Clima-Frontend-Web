import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    getGovernorateProfile,
    getProfileReference,
    type ProfileParams,
} from "@/lib/api";

export const profileKeys = {
    reference: ["profile", "reference"] as const,
    detail: (params: ProfileParams | null) => ["profile", "detail", params] as const,
};

/** Dropdown data (governorates, variables, scenarios, year ranges). Rarely changes. */
export function useProfileReference() {
    return useQuery({
        queryKey: profileKeys.reference,
        queryFn: ({ signal }) => getProfileReference(signal),
        staleTime: Infinity,
    });
}

/** Runs only once `params` is set (i.e. after the first submit). */
export function useGovernorateProfile(params: ProfileParams | null) {
    return useQuery({
        queryKey: profileKeys.detail(params),
        queryFn: ({ signal }) => getGovernorateProfile(params as ProfileParams, signal),
        enabled: params !== null,
        // Keep showing the old profile (dimmed) while a new one loads.
        placeholderData: keepPreviousData,
    });
}