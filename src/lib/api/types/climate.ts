import type {GeographyType, TemporalResolution} from "./common";

// ---- 3. Climate variables ----------------------------------------------

export interface ClimateVariable {
    id: number;
    code: string;
    name_ar: string;
    name_en: string;
    name_fr: string;
    unit: string;
    source_parameter: string;
}

// ---- 4. Historical observations (capped at 5 000 rows) -------------------

export interface ClimateObservationParams {
    governorate?: string;
    variable?: string;
    year?: number;
    month?: number;
    source?: string;
}

export interface ClimateObservation {
    governorate: string; // Arabic name
    governorate_en: string;
    governorate_fr: string;
    governorate_code: string;
    lat: number | null;
    lon: number | null;
    variable: string;
    variable_name_ar: string;
    variable_name_en: string;
    variable_name_fr: string;
    year: number;
    month: number;
    value: number;
    unit: string;
    source: string;
    data_mode: string;
}

export interface ProtectedAreaObservationParams {
    protected_area?: string;
    variable?: string;
    year?: number;
    month?: number;
    source?: string;
}

export interface ProtectedAreaObservation {
    protected_area: string; // Arabic name
    protected_area_en: string;
    protected_area_fr: string;
    protected_area_code: string;
    lat: number | null;
    lon: number | null;
    variable: string;
    variable_name_ar: string;
    variable_name_en: string;
    year: number;
    month: number;
    value: number;
    unit: string;
    source: string;
    data_mode: string;
}

// ---- 5. Future climate data (capped at 10 000 rows) ----------------------

export interface FutureScenario {
    scenario_family: string;
    scenario: string;
    model_name: string;
    temporal_resolution: TemporalResolution;
    count: number;
}

export interface ClimateCascadeVariable {
    id: number;
    code: string;
    name_ar: string;
    name_en: string;
    name_fr: string;
    unit: string;
}

export interface ClimateMapCascadeSelection {
    variable?: string;
    scenario_family?: string;
    scenario?: string;
    model_name?: string;
    ensemble_member?: string;
    temporal_resolution?: TemporalResolution;
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
}

export interface ClimateMapCascadeParams extends Partial<ClimateMapCascadeSelection> {
    data_type?: "historical" | "future" | "heat";
    /** Optional dataset scope for comparison controls; map callers may omit it. */
    geography_type?: string;
    /** Optional historical provenance filters for comparison controls. */
    data_source?: string;
    data_mode?: string;
    /** Let comparison controls list scenarios across all scenario families. */
    include_all_families?: boolean;
}

export interface ClimateMapCascadeOptions {
    variables: ClimateCascadeVariable[];
    scenario_families: string[];
    scenarios: string[];
    models: string[];
    ensemble_members: string[];
    temporal_resolutions: TemporalResolution[];
    years: number[];
    months: number[];
    days: number[];
    hours: number[];
}

export interface ClimateMapCascadeResponse {
    selected: ClimateMapCascadeSelection;
    options: ClimateMapCascadeOptions;
}

export type FutureClimateCascadeSelection = ClimateMapCascadeSelection;
export type FutureClimateCascadeParams = ClimateMapCascadeParams;
export type FutureClimateCascadeOptions = ClimateMapCascadeOptions;
export type FutureClimateCascadeResponse = ClimateMapCascadeResponse;

export interface FutureObservationParams {
    geography_type?: GeographyType;
    geography_code?: string;
    variable?: string;
    scenario_family?: string;
    scenario?: string;
    model_name?: string;
    temporal_resolution?: TemporalResolution;
    year?: number;
    month?: number;
    /** Daily / hourly resolution only. */
    day?: number;
    /** Hourly resolution only (0–23). */
    hour?: number;
}

export interface FutureClimateObservation {
    geography_type: GeographyType;
    geography_code: string;
    geography_name_ar: string;
    geography_name_en: string;
    geography_name_fr: string;
    variable: string;
    variable_name_ar: string;
    variable_name_en: string;
    scenario_family: string;
    scenario: string;
    model_name: string;
    ensemble_member: string;
    temporal_resolution: TemporalResolution;
    year: number;
    month: number;
    day: number | null;
    hour: number | null;
    value: number;
    unit: string;
    source: string;
    method: string;
    data_quality: string;
}
