import type {GeographyType, MonthParam, TemporalResolution} from "./common";

// ---- 6.1 / 6.2 Latest historical maps -----------------------------------

export interface ClimateMapParams {
    /** Default `tmp`. */
    variable?: string;
    /** Default 2024. */
    year?: number;
    /** Default 1. */
    month?: number;
}

/** One value per governorate (6.1) or protected area (6.2). */
export interface ClimateMapPoint {
    code: string;
    name_ar: string;
    name_en: string;
    name_fr: string;
    lat: number | null;
    lon: number | null;
    variable: string;
    value: number;
    unit: string;
    year: number;
    month: number;
    source: string;
}

// ---- 6.3 Future map ------------------------------------------------------

export interface FutureClimateMapParams {
    /** Default `governorate`. */
    geography_type?: GeographyType;
    /** Default `tmp`. */
    variable?: string;
    /** Default `SSP`. */
    scenario_family?: string;
    /** Default `SSP2-4.5`. */
    scenario?: string;
    /** Omit to include all models. */
    model_name?: string;
    /** Default `monthly`. */
    temporal_resolution?: TemporalResolution;
    /** Default 2050. */
    year?: number;
    /** Default 1. */
    month?: number;
    /** Required for daily / hourly. */
    day?: number;
    /** Required for hourly (0–23). */
    hour?: number;
}

export interface FutureClimateMapPoint {
    code: string;
    name_ar: string;
    name_en: string;
    name_fr: string;
    geography_type: GeographyType;
    variable: string;
    value: number;
    unit: string;
    scenario_family: string;
    scenario: string;
    model_name: string;
    temporal_resolution: TemporalResolution;
    year: number;
    month: number;
    day: number | null;
    hour: number | null;
    source: string;
    method: string;
    data_quality: string;
}

// ---- 6.4 Future heat days map --------------------------------------------

export interface FutureHeatDaysParams {
    /** Default `governorate`. */
    geography_type?: GeographyType;
    /** Default `tmx` (should be a max-temperature variable). */
    variable?: string;
    scenario_family?: string;
    scenario?: string;
    model_name?: string;
    /** Default 2030. */
    year?: number;
    /** 1–12 or "all" (default: all months). */
    month?: MonthParam;
    /** °C, default 40. */
    threshold?: number;
}

/** `value` is the NUMBER OF DAYS above the threshold, not a temperature. */
export interface FutureHeatDaysPoint {
    code: string;
    name_ar: string;
    name_en: string;
    geography_type: GeographyType;
    variable: "heat_days_over_threshold";
    source_variable: string;
    value: number;
    unit: string;
    threshold: number;
    average_temperature: number;
    max_temperature: number;
    min_temperature: number;
    scenario_family: string;
    scenario: string;
    model_name: string | null;
    temporal_resolution: "daily_count";
    year: number;
    month: number | null;
    day: number | null;
    hour: number | null;
    method: string;
    data_quality: string;
}
