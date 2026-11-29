import type {AnnualSeriesPoint, GovernorateProfile, ProfileParams, ProfileReference, YearRange,} from "@/lib/api";
import type {FilterOption} from "@/components/shared-components/FilterSelect";
import type {Locale} from "@/lib/i18n/messages";
import type {
    AnnualTemperature,
    ClimateVariableRow,
    Extreme,
    MonthlyTemperature,
    SeasonStat,
} from "@/lib/climate-profile-data";

// ---- Form state ---------------------------------------------------------

export type ProfileFilters = {
    governorate: string;
    climateMetric: string;
    scenario: string;
};

export type PeriodsState = {
    reference: { from: string; to: string };
    projected: { from: string; to: string };
};

const REFERENCE_WINDOW_YEARS = 30;
const PROJECTED_WINDOW_YEARS = 20;

export function defaultPeriods(ranges: YearRanges): PeriodsState {
    const refTo = ranges.historical.max;
    const refFrom = Math.max(ranges.historical.min, refTo - (REFERENCE_WINDOW_YEARS - 1));
    const mid = Math.round((ranges.future.min + ranges.future.max) / 2);


    const projTo = Math.min(ranges.future.max, mid + PROJECTED_WINDOW_YEARS / 2 - 1);
    const projFrom = Math.max(ranges.future.min, projTo - (PROJECTED_WINDOW_YEARS - 1));

    return {
        reference: {from: refFrom.toString(), to: refTo.toString()},
        projected: {from: projFrom.toString(), to: projTo.toString()},
    }
}


/** Defaults from the API docs. */
export const DEFAULT_PERIODS: PeriodsState = {
    reference: {from: "2020", to: "2025"},
    projected: {from: "2041", to: "2060"},
};

export function toProfileParams(f: ProfileFilters, p: PeriodsState): ProfileParams {
    return {
        governorate: f.governorate,
        variable: f.climateMetric,
        scenario: f.scenario,
        baseline_start: Number(p.reference.from),
        baseline_end: Number(p.reference.to),
        future_start: Number(p.projected.from),
        future_end: Number(p.projected.to),
    };
}

// ---- Dropdown options ------------------------------------------------------

export const toGovernorateOptions = (ref: ProfileReference, locale: Locale = "en"): FilterOption[] =>
    ref.governorates.map((g) => ({value: g.code, label: locale === "ar" ? g.name_ar : locale === "fr" ? g.name_fr || g.name_en : g.name_en}));

export const toVariableOptions = (ref: ProfileReference, locale: Locale = "en"): FilterOption[] =>
    ref.variables.map((v) => ({value: v.code, label: locale === "ar" ? v.name_ar : locale === "fr" ? v.name_fr || v.name_en : v.name_en}));

export const toScenarioOptions = (ref: ProfileReference): FilterOption[] =>
    ref.scenarios.map((s) => ({value: s, label: s}));

export type YearRanges = NonNullable<ProfileReference["year_ranges"]>;

/** Used when the backend doesn't send `year_ranges`. These are guesses — adjust to your data. */
const FALLBACK_YEAR_RANGES: YearRanges = {
    historical: {min: 1991, max: 2024},
    future: {min: 2025, max: 2100},
};

export const yearRangesOf = (ref?: ProfileReference): YearRanges =>
    ref?.year_ranges ?? FALLBACK_YEAR_RANGES;


export const toYearOptions = (range: YearRange): FilterOption[] =>
    Array.from({length: range.max - range.min + 1}, (_, i) => {
        const year = String(range.min + i);
        return {value: year, label: year};
    });
// ---- Formatting helpers ----------------------------------------------------

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const SEASON_LABELS: Record<string, { name: string; months: string }> = {
    DJF: {name: "Winter", months: "Dec - Feb"},
    MAM: {name: "Spring", months: "Mar - May"},
    JJA: {name: "Summer", months: "Jun - Aug"},
    SON: {name: "Autumn", months: "Sep - Nov"},
};

const fmt = (n: number | null | undefined, digits = 1) => (n ?? 0).toFixed(digits);
const signed = (n: number | null | undefined, digits = 1) => {
    const v = n ?? 0;
    return `${v >= 0 ? "+" : ""}${v.toFixed(digits)}`;
};
/** "20.3°C", "3.6 mm" — no space before ° or %. Renders "—" for null/undefined. */
const withUnit = (n: number | null | undefined, unit: string, digits = 1) =>
    n == null ? "—" : /^[°%]/.test(unit) ? `${fmt(n, digits)}${unit}` : `${fmt(n, digits)} ${unit}`;
const pct = (base: number | null, future: number | null) =>
    base == null || future == null || base === 0
        ? "—"
        : `${signed(((future - base) / Math.abs(base)) * 100)}%`;

// ---- Profile → UI props ----------------------------------------------------

export const toMonthlySeries = (p: GovernorateProfile): MonthlyTemperature[] =>
    p.monthly.map((m) => ({
        month: MONTH_SHORT[m.month - 1] ?? String(m.month),
        reference: m.baseline ?? 0,
        projected: m.future ?? 0,
    }));

export const toAnnualSeries = (p: GovernorateProfile): AnnualTemperature[] => {
    const series: AnnualSeriesPoint[] = p.annual_historical.length > 0 ? p.annual_historical : p.annual_future;
    return series.map((a) => (
        {
            year: String(a.year),
            temperature: a.value,
        }
    ))
}

export const toSeasons = (p: GovernorateProfile): SeasonStat[] =>
    p.seasonal.map((s) => {
        const label = SEASON_LABELS[s.season] ?? {name: s.season, months: ""};
        return {
            name: label.name,
            months: label.months,
            from: withUnit(s.baseline, p.variable.unit),
            value: withUnit(s.future, p.variable.unit),
            change: pct(s.baseline, s.future),
        };
    });

export function toExtremes(p: GovernorateProfile): Extreme[] {
    const {unit} = p.variable;
    const {historical, future} = p.extremes;
    return [
        {label: "Historical minimum", value: withUnit(historical.minimum?.value, unit)},
        {label: "Historical maximum", value: withUnit(historical.maximum?.value, unit)},
        {label: "Future Minimum", value: withUnit(future.minimum?.value, unit)},
        {label: "Future Maximum", value: withUnit(future.maximum?.value, unit)},
    ];
}

export function toTechnicalRows(p: GovernorateProfile): ClimateVariableRow[] {
    const {name_en, unit} = p.variable;
    const base = p.comparison.find((c) => c.name_en === "Baseline") ?? p.comparison[0];
    const future = p.comparison.find((c) => c.name_en === "Future") ?? p.comparison[0];
    if (!base || !future)
        return [];
    const {selected_summary: s} = p;
    return [
        {
            variable: `${name_en} (avg)`,
            base: withUnit(s.baseline_value, unit),
            future: withUnit(s.future_value, unit),
            change: s.percent_change == null ? "—" : `${signed(s.percent_change)}%`,
        },
        {
            variable: "Trend per year (historical)",
            base: withUnit(p.historical_trend_slope_per_year, unit, 3),
            future: "—",
            change: "—",
        },
        {
            variable: "Trend per year (future)",
            base: "—",
            future: withUnit(p.future_trend_slope_per_year, unit, 3),
            change: "—",
        },
    ];
}

export function buildAnalyticsSummary(p: GovernorateProfile): string {
    const {selected_summary: s, governorate, variable, scenario} = p;
    const {baseline_period: b, future_period: f} = p;

    if (s.absolute_change == null) {
        return `No data available for ${governorate.name_en} under ${scenario} for the selected periods.`;
    }

    const direction = s.absolute_change >= 0 ? "higher" : "lower";
    let text = `${governorate.name_en} is projected to be ${withUnit(
        Math.abs(s.absolute_change),
        variable.unit
    )} ${direction} in ${f.start}–${f.end} than in ${b.start}–${b.end} under ${scenario}.`;

    const validMonths = p.monthly.filter((m) => m.change != null);
    if (validMonths.length > 0) {
        const top = validMonths.reduce((a, m) => ((m.change ?? 0) > (a.change ?? 0) ? m : a));
        const low = validMonths.reduce((a, m) => ((m.change ?? 0) < (a.change ?? 0) ? m : a));
        text += ` The biggest increase is in ${MONTH_LONG[top.month - 1]} (${signed(top.change)}${variable.unit}), and the smallest is in ${MONTH_LONG[low.month - 1]} (${signed(low.change)}${variable.unit}).`;
    }
    return text;
}
