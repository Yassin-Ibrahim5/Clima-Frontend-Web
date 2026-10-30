import {get} from "./client";
import {
    ClimateObservation,
    ClimateObservationParams,
    ClimateVariable, ClimateMapCascadeParams, ClimateMapCascadeResponse,
    FutureClimateObservation, FutureScenario, ProtectedAreaObservation,
    ProtectedAreaObservationParams
} from "@/lib/api/types";
import {getCompareOptions} from "./comparison";

export const getClimateVariables = (signal?: AbortSignal) =>
    get<ClimateVariable[]>("/climate-variables/", undefined, signal);

export const getClimateObservations = (
    params?: ClimateObservationParams, signal?: AbortSignal
) => get<ClimateObservation[]>("/climate-observations/", params, signal);

export const getProtectedAreaObservations = (
    params?: ProtectedAreaObservationParams, signal?: AbortSignal
)=> get<ProtectedAreaObservation[]>("/protected-area-observations/", params, signal);

// The Dashboard still needs its legacy model/resolution list. The comparison
// options are more detailed and include variable, geography, and member keys.
export const getFutureScenarios = async (signal?: AbortSignal): Promise<FutureScenario[]> => {
    const {future_combinations: rows} = await getCompareOptions(signal);
    const grouped = new Map<string, FutureScenario>();
    rows.forEach((row) => {
        const key = [row.scenario_family, row.scenario, row.model_name, row.temporal_resolution].join("|");
        const existing = grouped.get(key);
        if (existing) {
            existing.count += row.row_count;
        } else {
            grouped.set(key, {
                scenario_family: row.scenario_family,
                scenario: row.scenario,
                model_name: row.model_name,
                temporal_resolution: row.temporal_resolution,
                count: row.row_count,
            });
        }
    });
    return Array.from(grouped.values());
};

export const getClimateMapFilters = (
    params: ClimateMapCascadeParams = {}, signal?: AbortSignal
) => get<ClimateMapCascadeResponse>("/climate-map-filters/", params, signal);

export const getFutureClimateCascade = getClimateMapFilters;

export const getFutureClimateObservations = (
    params?: ClimateObservationParams, signal?: AbortSignal
) => get<FutureClimateObservation[]>("/future-climate-observations/", params, signal);
