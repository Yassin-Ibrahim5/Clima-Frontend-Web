import type {GeographyType, TemporalResolution} from "./common";

// ---- 6.1 / 6.2 Latest historical maps -----------------------------------

export interface ClimateMapParams {
    variable: string;
    year: number;
    month: number;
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

/** A future map selection; the endpoint returns all available geographic coverage. */
export interface FutureClimateMapParams {
    variable: string;
    geography_type?: GeographyType;
    scenario_family?: string;
    scenario: string;
    /** Omit to include all models. */
    model_name?: string;
    /** Omit to average across available ensemble members. */
    ensemble_member?: string;
    temporal_resolution: TemporalResolution;
    year: number;
    month: number;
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
    model_name: string | null;
    ensemble_member: string | null;
    temporal_resolution: TemporalResolution;
    year: number;
    month: number;
    day: number | null;
    hour: number | null;
    source: string;
    method: string;
    data_quality: string;
}

export type MarkazDataset = "historical" | "future";

export interface MarkazClimatePeriodParams {
    dataset: MarkazDataset;
    variable: string;
    year_from: number;
    year_to: number;
    governorate: string;
    scenario?: string;
}

export interface MarkazClimatePeriodPoint {
    code: string;
    name_ar: string;
    name_en: string;
    governorate: string;
    lat: number;
    lon: number;
    variable: string;
    value: number;
    unit: string;
    year_from: number;
    year_to: number;
    dataset: MarkazDataset;
    scenario: string | null;
    month_count: number;
    cells: number;
    coverage: number;
    model_count?: number;
}

export interface MarkazFeatureProperties {
    code: string;
    name_ar: string;
    name_en: string;
    governorate: string;
    lat: number;
    lon: number;
    area_km2: number;
}

export type MarkazFeature = import("geojson").Feature<
    import("geojson").Polygon | import("geojson").MultiPolygon,
    MarkazFeatureProperties
>;

export type MarkazFeatureCollection = import("geojson").FeatureCollection<
    import("geojson").Polygon | import("geojson").MultiPolygon,
    MarkazFeatureProperties
>;

// ---- 6.4 Future heat days map --------------------------------------------

/** A heat-days selection; the endpoint returns all available geographic coverage. */
export interface FutureHeatDaysParams {
    /** Heat-day filters use the available maximum-temperature variable. */
    variable: string;
    geography_type?: GeographyType;
    scenario_family?: string;
    scenario: string;
    model_name?: string;
    /** Omit to average across available ensemble members. */
    ensemble_member?: string;
    year: number;
    month: number;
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
    ensemble_member?: string | null;
    temporal_resolution: "daily_count";
    year: number;
    month: number | null;
    day: number | null;
    hour: number | null;
    method: string;
    data_quality: string;
}
