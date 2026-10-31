import {get} from "./client";
import type {FutureClimateObservation, FutureObservationParams} from "./types";

/**
 * Projected observations for one governorate / variable / scenario / model.
 * Leave `year` out to get every year in one request.
 */
export const getFutureSeries = (params: FutureObservationParams, signal?: AbortSignal) =>
    get<FutureClimateObservation[]>("/future-climate-observations/", params, signal);