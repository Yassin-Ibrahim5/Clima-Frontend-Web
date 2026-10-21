import {get} from "./client";
import {
    ClimateObservation,
    ClimateObservationParams,
    ClimateVariable, FutureClimateObservation, FutureScenario, ProtectedAreaObservation,
    ProtectedAreaObservationParams
} from "@/lib/api/types";

export const getClimateVariables = (signal?: AbortSignal) =>
    get<ClimateVariable[]>("/climate-variables/", undefined, signal);

export const getClimateObservations = (
    params?: ClimateObservationParams, signal?: AbortSignal
) => get<ClimateObservation[]>("/climate-observations/", params, signal);

export const getProtectedAreaObservations = (
    params?: ProtectedAreaObservationParams, signal?: AbortSignal
)=> get<ProtectedAreaObservation[]>("/protected-area-observations/", params, signal);

export const getFutureScenarios = (signal?: AbortSignal) =>
    get<FutureScenario[]>("/future-scenarios/", undefined, signal);

export const getFutureClimateObservations = (
    params?: ClimateObservationParams, signal?: AbortSignal
) => get<FutureClimateObservation[]>("/future-climate-observations/", params, signal);