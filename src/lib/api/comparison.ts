import {get, post} from "./client";
import type {
    CompareOptions,
    CompareGeographiesParams,
    CompareGeographiesResponse,
    CompareRequest,
    CompareResponse,
    GovernoratesComparison,
    GovernoratesComparisonParams,
    PeriodsComparison,
    PeriodsComparisonParams,
} from "./types";

/** Legacy endpoint, `type=periods`. Prefer `compareClimate` for new work. */
export const getPeriodsComparison = (
    params: PeriodsComparisonParams = {},
    signal?: AbortSignal
) => get<PeriodsComparison>("/climate-comparison/", {...params, type: "periods"}, signal);

/** Legacy endpoint, `type=governorates`. */
export const getGovernoratesComparison = (
    params: GovernoratesComparisonParams = {},
    signal?: AbortSignal
) =>
    get<GovernoratesComparison>(
        "/climate-comparison/",
        {
            ...params,
            type: "governorates",
            // The API expects a comma-separated string, not repeated params.
            governorates: Array.isArray(params.governorates)
                ? params.governorates.join(",")
                : params.governorates,
        },
        signal
    );

/** Unified engine: 2–8 sides, historical and/or future. */
export const compareClimate = (body: CompareRequest, signal?: AbortSignal) =>
    post<CompareResponse>("/climate-compare/", body, {signal});

export const getCompareOptions = (signal?: AbortSignal) =>
    get<CompareOptions>("/climate-compare/options/", undefined, signal);

export const getCompareGeographies = (
    params: CompareGeographiesParams,
    signal?: AbortSignal
) => get<CompareGeographiesResponse>("/climate-compare/geographies/", params, signal);
