/** Month number 1–12, or "all" where the API accepts it. */
export type MonthParam = number | "all";

export type GeographyType = "governorate" | "protected_area";
export type TemporalResolution = "monthly" | "daily" | "hourly";

/** Inclusive [start, end] year pair. */
export type YearPair = [start: number, end: number];

export interface YearRange {
    min: number;
    max: number;
}

export interface VariableRef {
    code: string;
    name_ar: string;
    name_en: string;
    name_fr?: string;
    unit: string;
    colors?: string[];
}

export interface GovernorateRef {
    code: string;
    name_ar: string;
    name_en: string;
    name_fr?: string;
}

/** One point of a yearly series. */
export interface SeriesPoint {
    year: number;
    average: number;
}

/** Shape used by `risk-rasters/layers/` and `export/risk-layers/`. */
export interface ListResponse<T> {
    count: number;
    limit: number;
    results: T[];
}

/** Shape used by `export/data/`. */
export interface PaginatedResponse<T> extends ListResponse<T> {
    offset: number;
}

/** The three error shapes documented in section 12 (all fields optional). */
export interface ApiErrorBody {
    ok?: false;
    error?: string | {
        code?: string;
        field?: string;
        message?: string;
        value?: unknown;
        allowed_values?: unknown[];
        required?: string[];
    };
    message?: string;
    layer_id?: number;
}
