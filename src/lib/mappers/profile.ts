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

export function toProfileParams(f: ProfileFilters, start: number, end: number): ProfileParams {
    return {
        governorate: f.governorate,
        variable: f.climateMetric,
        scenario: f.scenario,
        baseline_start: start,
        baseline_end: end,
        future_start: start,
        future_end: end,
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
export const formatProfileValue = withUnit;
export const formatSignedProfileValue = (n: number | null | undefined, unit: string, digits = 1) =>
    n == null ? "—" : `${signed(n, digits)}${/^[°%]/.test(unit) ? unit : ` ${unit}`}`;
const pct = (base: number | null, future: number | null) =>
    base == null || future == null || base === 0
        ? "—"
        : `${signed(((future - base) / Math.abs(base)) * 100)}%`;

export interface WindowAnnualPoint {
    year: string;
    value: number;
    source: "observed" | "projected";
}

/** Build one five-year timeline, preferring observed values where both sources cover a year. */
export function toWindowAnnualSeries(p: GovernorateProfile, start: number, end: number): WindowAnnualPoint[] {
    const observed = new Map(p.annual_historical.map((point) => [point.year, point.value]));
    const projected = new Map(p.annual_future.map((point) => [point.year, point.value]));
    const points: WindowAnnualPoint[] = [];

    for (let year = start; year <= end; year += 1) {
        const observedValue = observed.get(year);
        if (observedValue != null) {
            points.push({year: String(year), value: observedValue, source: "observed"});
            continue;
        }
        const projectedValue = projected.get(year);
        if (projectedValue != null) points.push({year: String(year), value: projectedValue, source: "projected"});
    }

    return points;
}

export function summarizeWindow(points: WindowAnnualPoint[]) {
    if (!points.length) {
        return {average: null, change: null, percentChange: null, first: null, last: null};
    }

    const average = points.reduce((sum, point) => sum + point.value, 0) / points.length;
    const first = points[0];
    const last = points[points.length - 1];
    const change = last.value - first.value;
    const percentChange = first.value === 0 ? null : (change / Math.abs(first.value)) * 100;

    return {average, change, percentChange, first, last};
}

// ---- Profile → UI props ----------------------------------------------------

export const toMonthlySeries = (p: GovernorateProfile): MonthlyTemperature[] =>
    p.monthly.map((m) => ({
        month: MONTH_SHORT[m.month - 1] ?? String(m.month),
        reference: m.baseline,
        projected: m.future,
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
