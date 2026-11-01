import { get } from "./client";
import type {
    ClimateMapParams,
    ClimateMapPoint,
    FutureClimateMapParams,
    FutureClimateMapPoint,
    FutureHeatDaysParams,
    FutureHeatDaysPoint,
    MarkazClimatePeriodParams,
    MarkazClimatePeriodPoint,
    MarkazFeatureCollection,
} from "./types";

export const getLatestClimateMap = (params: ClimateMapParams, signal?: AbortSignal) =>
    get<ClimateMapPoint[]>("/latest-climate-map/", params, signal);

export const getLatestProtectedAreaClimateMap = (
    params: ClimateMapParams,
    signal?: AbortSignal
) => get<ClimateMapPoint[]>("/latest-protected-area-climate-map/", params, signal);

export const getFutureClimateMap = (
    params: FutureClimateMapParams,
    signal?: AbortSignal
) => get<FutureClimateMapPoint[]>("/future-climate-map/", params, signal);

/** `value` is the number of days above `threshold`. */
export const getFutureHeatDaysMap = (
    params: FutureHeatDaysParams,
    signal?: AbortSignal
) => get<FutureHeatDaysPoint[]>("/future-heat-days-map/", params, signal);

export const getMarkazClimatePeriodMap = (
    params: MarkazClimatePeriodParams,
    signal?: AbortSignal,
) => get<MarkazClimatePeriodPoint[]>("/markaz-climate-period-map/", params, signal);

export const getMarkazGeoJSON = (governorate: string, signal?: AbortSignal) =>
    get<MarkazFeatureCollection>("/markaz/geojson/", {governorate}, signal);
