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

// The Dashboard still needs its legacy full-combination list. The map uses the cascade below.
export const getFutureScenarios = async (signal?: AbortSignal): Promise<FutureScenario[]> =>
    (await getCompareOptions(signal)).future_combinations;

export const getClimateMapFilters = (
    params: ClimateMapCascadeParams = {}, signal?: AbortSignal
) => get<ClimateMapCascadeResponse>("/climate-map-filters/", params, signal);

export const getFutureClimateCascade = getClimateMapFilters;

export const getFutureClimateObservations = (
    params?: ClimateObservationParams, signal?: AbortSignal
) => get<FutureClimateObservation[]>("/future-climate-observations/", params, signal);
