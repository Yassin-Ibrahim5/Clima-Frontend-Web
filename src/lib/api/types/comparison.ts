import type {GovernorateRef, MonthParam, SeriesPoint, VariableRef, YearPair} from "./common";

// ---- 7.1 Legacy comparison (GET /climate-comparison/) -------------------

interface ComparisonBaseParams {
    /** Default `tmp`. */
    variable?: string;
    /** Default "all". */
    month?: MonthParam;
}

export interface PeriodsComparisonParams extends ComparisonBaseParams {
    /** Default `cairo`. */
    governorate?: string;
    period1_start?: number;
    period1_end?: number;
    period2_start?: number;
    period2_end?: number;
}

export interface GovernoratesComparisonParams extends ComparisonBaseParams {
    /** Array or comma-separated string. Default `cairo,giza`. */
    governorates?: string[] | string;
    start_year?: number;
    end_year?: number;
}

export interface PeriodStats {
    label: string;
    start_year: number;
    end_year: number;
    count: number;
    average: number;
    minimum: number;
    maximum: number;
    series: SeriesPoint[];
}

export interface PeriodsComparison {
    comparison_type: "periods";
    month: string | number;
    variable: VariableRef;
    governorate: GovernorateRef;
    periods: PeriodStats[];
    difference: number;
    percentage_change: number;
}

export interface GovernorateStats {
    governorate: GovernorateRef;
    start_year: number;
    end_year: number;
    count: number;
    average: number;
    minimum: number;
    maximum: number;
    series: SeriesPoint[];
}

export interface GovernoratesComparison {
    comparison_type: "governorates";
    month: string | number;
    variable: VariableRef;
    start_year: number;
    end_year: number;
    governorates: GovernorateStats[];
}

// ---- 7.2 Unified comparison (POST /climate-compare/) --------------------

export type CompareSource = "historical" | "future";
export type CompareAggregation = "average" | "annual_total";

export interface CompareSide {
    label?: string;
    /** Default "historical". */
    source?: CompareSource;
    /** Falls back to the top-level `governorate`. */
    governorate?: string;
    /** Geography dataset to use. Historical supports governorates and protected areas. */
    geography_type?: string;
    /** Omit or use an empty string to include every location of the selected type. */
    geography_code?: string;
    /** Falls back to the top-level `years`. */
    years?: YearPair;
    /** Overrides the request-level month for this side. */
    month?: MonthParam;
    /** REQUIRED when `source` is "future". */
    scenario?: string;
    /** Future only. */
    scenario_family?: string;
    /** Future only. Omit to average all models (ensemble). */
    model_name?: string;
    /** Future only. Omit to average all ensemble members. */
    ensemble_member?: string;
    /** Future only. Defaults to monthly. */
    temporal_resolution?: "monthly" | "daily" | "hourly";
    /** Future daily/hourly data only. */
    day?: number;
    /** Future hourly data only, 0–23. */
    hour?: number;
    /** Historical only. */
    data_source?: string;
    /** Historical only. */
    data_mode?: string;
    /** Future only. Optional filters for raw observation provenance. */
    future_source?: string;
    data_quality?: string;
    method?: string;
}

export interface CompareRequest {
    /** Default `tmp`. */
    variable?: string;
    /** Default "all". */
    month?: MonthParam;
    /** Default governorate for all sides. */
    governorate?: string;
    /** Default [start, end] for all sides. */
    years?: YearPair;
    /** `average` is the default. `annual_total` sums within each year, then averages years. */
    aggregation?: CompareAggregation;
    /** 2–8 sides; the first one is the baseline. */
    sides: CompareSide[];
}

export interface CompareSeriesPoint extends SeriesPoint {
    count: number;
    months_covered: number;
}

export interface CompareEnsembleModel {
    model_name: string;
    average: number;
    count: number;
}

/**
 * Present on a future side when `model_name` is omitted.
 */
export interface CompareEnsemble {
    model_count: number;
    mean: number;
    min: number;
    max: number;
    models?: CompareEnsembleModel[];
    [key: string]: unknown;
}

export interface CompareDifferenceRange {
    min: number;
    max: number;
}

export interface CompareVsBaseline {
    difference: number | null;
    /** Always null for temperature variables. */
    percentage_change: number | null;
    difference_range?: CompareDifferenceRange | null;
    /** 12 monthly differences (Jan = index 0). */
    climatology_difference: (number | null)[];
}

export interface CompareSideResult {
    label: string;
    source: CompareSource;
    governorate?: GovernorateRef | null;
    geography?: {
        type: string;
        code: string | null;
        name_ar: string;
        name_en: string;
    };
    geography_type?: string;
    geography_code?: string | null;
    start_year: number;
    end_year: number;
    month: string | number;
    /** Raw records matched before completeness filtering. */
    count: number;
    /** Records included in the calculations after completeness filtering. */
    used_count?: number;
    /** Raw matched records excluded by completeness filtering. */
    excluded_count?: number;
    average: number | null;
    /** Not present on every side in the docs' example. */
    minimum?: number | null;
    maximum?: number | null;
    /** Future sides only. */
    scenario?: string;
    scenario_family?: string;
    model_name?: string;
    ensemble_member?: string;
    temporal_resolution?: "monthly" | "daily" | "hourly";
    aggregation?: CompareAggregation;
    data_source?: string | null;
    data_mode?: string | null;
    data_quality?: string | null;
    method?: string | null;
    day?: number | null;
    hour?: number | null;
    series: CompareSeriesPoint[];
    /** 12 monthly averages (Jan = index 0), null where there is no data. */
    climatology: (number | null)[];
    /** Least-squares slope in unit/decade. */
    trend_per_decade: number | null;
    /** Absent on the baseline side. */
    vs_baseline?: CompareVsBaseline;
    ensemble?: CompareEnsemble;
    /** Per-location values used only by the comparison map. */
    location_values?: CompareLocationValue[];
}

export interface CompareLocationValue {
    code: string;
    name_ar: string;
    name_en: string;
    geography_type: "governorate" | "protected_area";
    average: number;
}

export interface CompareResponse {
    comparison_type: "sides";
    variable: VariableRef;
    month: string | number;
    /** Always false for temperature variables. */
    percentage_change_available: boolean;
    aggregation?: CompareAggregation;
    baseline_index: number;
    notes?: string[];
    sides: CompareSideResult[];
    warnings?: string[];
}

// ---- 7.3 Options ----------------------------------------------------------

export interface CompareOptions {
    future_combinations: Array<{
        variable: string | null;
        scenario_family: string;
        scenario: string;
        model_name: string;
        ensemble_member: string;
        temporal_resolution: "monthly" | "daily" | "hourly";
        geography_type: string;
        row_count: number;
    }>;
    historical_combinations: Array<{
        variable: string | null;
        dataset: "governorate" | "protected_area";
        source: string;
        data_mode: string;
        row_count: number;
    }>;
    future_geography_types: string[];
    historical_geographies: Array<{
        geography_type: "governorate" | "protected_area";
        geography_code: string;
        name_ar: string;
        name_en: string;
    }>;
    future_governorate_codes: string[];
    unmatched_future_codes: string[];
    governorates_without_future_data: string[];
}

export interface CompareGeographyOption {
    geography_type: string;
    geography_code: string;
    name_ar: string;
    name_en: string;
    record_count: number;
}

export interface CompareGeographiesParams {
    source: CompareSource;
    variable: string;
    geography_type: string;
    start_year?: number;
    end_year?: number;
    month?: MonthParam;
    geography_code?: string;
    scenario_family?: string;
    scenario?: string;
    model_name?: string;
    ensemble_member?: string;
    temporal_resolution?: "monthly" | "daily" | "hourly";
    day?: number;
    hour?: number;
    data_source?: string;
    data_mode?: string;
    future_source?: string;
    data_quality?: string;
    method?: string;
}

export interface CompareGeographiesResponse {
    geographies: CompareGeographyOption[];
    available_years: number[];
    available_months: number[];
    available_days: number[];
    available_hours: number[];
}
