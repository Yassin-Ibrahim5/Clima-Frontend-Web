import type {GovernorateRef, MonthParam, SeriesPoint, VariableRef, YearPair} from "./common";
import type {FutureScenario} from "./climate";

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

export interface CompareSide {
    label?: string;
    /** Default "historical". */
    source?: CompareSource;
    /** Falls back to the top-level `governorate`. */
    governorate?: string;
    /** Falls back to the top-level `years`. */
    years?: YearPair;
    /** Overrides the request-level month for this side. */
    month?: MonthParam;
    /** REQUIRED when `source` is "future". */
    scenario?: string;
    /** Future only. Omit to average all models (ensemble). */
    model_name?: string;
    /** Future only. */
    geography_code?: string;
    /** Historical only. */
    data_source?: string;
    /** Historical only. */
    data_mode?: string;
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
    difference: number;
    /** Always null for temperature variables. */
    percentage_change: number | null;
    difference_range?: CompareDifferenceRange | null;
    /** 12 monthly differences (Jan = index 0). */
    climatology_difference: (number | null)[];
}

export interface CompareSideResult {
    label: string;
    source: CompareSource;
    governorate: GovernorateRef;
    start_year: number;
    end_year: number;
    month: string | number;
    count: number;
    average: number;
    /** Not present on every side in the docs' example. */
    minimum?: number;
    maximum?: number;
    /** Future sides only. */
    scenario?: string;
    model_name?: string;
    series: CompareSeriesPoint[];
    /** 12 monthly averages (Jan = index 0), null where there is no data. */
    climatology: (number | null)[];
    /** Least-squares slope in unit/decade. */
    trend_per_decade: number | null;
    /** Absent on the baseline side. */
    vs_baseline?: CompareVsBaseline;
    ensemble?: CompareEnsemble;
}

export interface CompareResponse {
    comparison_type: "sides";
    variable: VariableRef;
    month: string | number;
    /** Always false for temperature variables. */
    percentage_change_available: boolean;
    baseline_index: number;
    notes?: string[];
    sides: CompareSideResult[];
    warnings?: string[];
}

// ---- 7.3 Options ----------------------------------------------------------

export interface CompareOptions {
    future_combinations: FutureScenario[];
    future_governorate_codes: string[];
    unmatched_future_codes: string[];
    governorates_without_future_data: string[];
}
