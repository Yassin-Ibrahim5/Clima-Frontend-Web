import type {GovernorateRef, VariableRef, YearRange,} from "./common";

export interface ProfileReference {
    governorates: GovernorateRef[];
    variables: VariableRef[];
    scenarios: string[];
    year_ranges?: {
        historical: YearRange;
        future: YearRange;
    };
}

export interface ProfileParams {
    /** Required: governorate `code`. */
    governorate: string;
    /** Default `tmp`. */
    variable?: string;
    /** Default `SSP2-4.5`. */
    scenario?: string;
    /** Default 1991. */
    baseline_start?: number;
    /** Default 2020. */
    baseline_end?: number;
    /** Default 2041. */
    future_start?: number;
    /** Default 2060. */
    future_end?: number;
}

export interface ProfilePeriod {
    start: number;
    end: number;
}

export interface ProfileSummary {
    code: string;
    unit: string;
    baseline_value: number | null;
    future_value: number | null;
    absolute_change: number | null;
    percent_change: number | null;
    baseline_complete_years: number;
    future_complete_years: number;
}

export interface ProfileComparisonRow {
    code: string;
    name_en: string;
    name_ar?: string;
    name_fr?: string;
    unit: string;
    baseline_value: number | null;
    future_value: number | null;
    absolute_change: number | null;
    percent_change: number | null;
    baseline_available: boolean;
    future_available: boolean;
}

export interface ProfileMonthly {
    /** 1–12 */
    month: number;
    baseline: number | null;
    future: number | null;
    change: number | null;
    baseline_min: number | null;
    baseline_max: number | null;
    future_min: number | null;
    future_max: number | null;
}

export interface ProfileSeasonal {
    /** e.g. "DJF", "MAM", "JJA", "SON" */
    season: string;
    baseline: number | null;
    future: number | null;
    change: number | null;
    baseline_count: number;
    future_count: number;
}

export interface ProfileExtremePoint {
    year: number;
    month: number;
    value: number;
}

export interface ProfileExtremes {
    historical: { minimum: ProfileExtremePoint | null; maximum: ProfileExtremePoint | null };
    future: { minimum: ProfileExtremePoint | null; maximum: ProfileExtremePoint | null };
}

export interface ProfileRecords {
    historical_months: number;
    future_months: number;
}

export interface AnnualSeriesPoint {
    year: number;
    value: number;
    months_count: number;
}

export interface GovernorateProfile {
    ok: boolean;
    governorate: GovernorateRef;
    variable: VariableRef;
    scenario: string;
    baseline_period: ProfilePeriod;
    future_period: ProfilePeriod;
    selected_summary: ProfileSummary;
    historical_trend_slope_per_year: number | null;
    future_trend_slope_per_year: number | null;
    comparison: ProfileComparisonRow[];
    monthly: ProfileMonthly[];
    annual_historical: AnnualSeriesPoint[];
    annual_future: AnnualSeriesPoint[];
    seasonal: ProfileSeasonal[];
    extremes: ProfileExtremes;
    records: ProfileRecords;
}

export type ProfileExportFormat = "csv" | "excel";
