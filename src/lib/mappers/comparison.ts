import type {FilterOption} from "@/components/shared-components/FilterSelect";
import type {
    CompareRequest,
    CompareResponse,
    CompareSide,
    CompareSource,
    MonthParam,
    ProfileReference,
    YearRange,
} from "@/lib/api";
import type {ChartSeries} from "@/lib/climate-profile-data";
import {toScenarioOptions, toYearOptions} from "@/lib/mappers/profile";

export type ComparisonType = "periods" | "governorates";

export type ComparisonFilters = {
    governorate: string;
    secondGovernorate: string;
    climateMetric: string;
    scenario: string;
    month: string;
    comparisonType: ComparisonType;
};

export type ComparisonPeriodsState = {
    first: { from: string; to: string };
    second: { from: string; to: string };
};

export const DEFAULT_COMPARISON_PERIODS: ComparisonPeriodsState = {
    first: {from: "1991", to: "2020"},
    second: {from: "2041", to: "2060"},
};

export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const fmt = (n: number | null | undefined, digits = 1) =>
    n == null ? "—" : n.toFixed(digits);

const withUnit = (n: number | null | undefined, unit: string, digits = 1) => {
    if (n == null) return "—";
    return /^[°%]/.test(unit) ? `${fmt(n, digits)}${unit}` : `${fmt(n, digits)} ${unit}`;
};

export type ComparisonOverviewRow = {
    label: string;
    average: string;
    minimum: string;
    maximum: string;
    records: string;
};

export type ComparisonChartPoint = {
    month: string;
    first: number | null;
    second: number | null;
};

export function toAllYearOptions(ref: ProfileReference | undefined): FilterOption[] {
    if (!ref) return [];
    const hist = ref.year_ranges?.historical;
    const future = ref.year_ranges?.future;
    const min = Math.min(hist?.min ?? Infinity, future?.min ?? Infinity);
    const max = Math.max(hist?.max ?? -Infinity, future?.max ?? -Infinity);
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
        return toYearOptions(hist ?? future);
    }
    return toYearOptions({min, max});
}

export function toComparisonScenarioOptions(ref: ProfileReference | undefined): FilterOption[] {
    return ref ? toScenarioOptions(ref) : [];
}

function clampYear(year: number, range: YearRange | undefined, fallback: number) {
    if (!range) return fallback;
    return Math.min(range.max, Math.max(range.min, year));
}

export function defaultComparisonPeriods(ref: ProfileReference): ComparisonPeriodsState {
    const hist = ref.year_ranges?.historical;
    const future = ref.year_ranges?.future;
    return {
        first: {
            from: String(clampYear(1991, hist, hist?.min ?? 1991)),
            to: String(clampYear(2020, hist, hist?.max ?? 2020)),
        },
        second: {
            from: String(clampYear(2041, future ?? hist, future?.min ?? 2041)),
            to: String(clampYear(2060, future ?? hist, future?.max ?? 2060)),
        },
    };
}

function parseYearPair(from: string, to: string, label: string): [number, number] | string {
    const start = Number(from);
    const end = Number(to);
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
        return `${label}: choose a start and end year.`;
    }
    if (start > end) {
        return `${label}: start year cannot be greater than end year.`;
    }
    return [start, end];
}

function inferSource(
    start: number,
    end: number,
    scenario: string,
    ranges: ProfileReference["year_ranges"] | undefined,
): CompareSource | string {
    const histMax = ranges?.historical?.max;
    const futureMin = ranges?.future?.min ?? 2015;
    const looksFuture = start >= futureMin && (histMax == null || start > histMax || end > histMax);

    if (looksFuture) {
        if (!scenario) {
            return "Select a scenario to compare future years.";
        }
        return "future";
    }
    return "historical";
}

export function toCompareRequest(
    filters: ComparisonFilters,
    periods: ComparisonPeriodsState,
    ref: ProfileReference | undefined,
): CompareRequest | {error: string} {
    if (!filters.governorate) return {error: "Choose a governorate."};
    if (!filters.climateMetric) return {error: "Choose a climate variable."};

    const month: MonthParam = filters.month === "all" || filters.month === ""
        ? "all"
        : Number(filters.month);

    if (filters.comparisonType === "governorates") {
        if (!filters.secondGovernorate) return {error: "Choose a second governorate."};
        if (filters.secondGovernorate === filters.governorate) {
            return {error: "Choose two different governorates."};
        }
        const years = parseYearPair(periods.first.from, periods.first.to, "Period");
        if (typeof years === "string") return {error: years};

        const source = inferSource(years[0], years[1], filters.scenario, ref?.year_ranges);
        if (source !== "historical" && source !== "future") return {error: source};

        const shared: Pick<CompareSide, "source" | "years" | "scenario"> = {
            source,
            years,
            ...(source === "future" ? {scenario: filters.scenario} : {}),
        };

        return {
            variable: filters.climateMetric,
            month,
            sides: [
                {label: "First governorate", governorate: filters.governorate, ...shared},
                {label: "Second governorate", governorate: filters.secondGovernorate, ...shared},
            ],
        };
    }

    const firstYears = parseYearPair(periods.first.from, periods.first.to, "First period");
    if (typeof firstYears === "string") return {error: firstYears};
    const secondYears = parseYearPair(periods.second.from, periods.second.to, "Second period");
    if (typeof secondYears === "string") return {error: secondYears};

    const firstSource = inferSource(firstYears[0], firstYears[1], filters.scenario, ref?.year_ranges);
    if (firstSource !== "historical" && firstSource !== "future") return {error: firstSource};
    const secondSource = inferSource(secondYears[0], secondYears[1], filters.scenario, ref?.year_ranges);
    if (secondSource !== "historical" && secondSource !== "future") return {error: secondSource};

    const side = (
        label: string,
        years: [number, number],
        source: CompareSource,
    ): CompareSide => ({
        label,
        source,
        governorate: filters.governorate,
        years,
        ...(source === "future" ? {scenario: filters.scenario} : {}),
    });

    return {
        variable: filters.climateMetric,
        month,
        sides: [
            side("First Period", firstYears, firstSource),
            side("Second Period", secondYears, secondSource),
        ],
    };
}

export function toComparisonChart(
    data: CompareResponse,
): {points: ComparisonChartPoint[]; series: ChartSeries[]; xKey: "month"; title: string; description: string} {
    const [a, b] = data.sides;
    const points: ComparisonChartPoint[] = MONTH_SHORT.map((month, i) => ({
        month,
        first: a?.climatology?.[i] ?? null,
        second: b?.climatology?.[i] ?? null,
    }));

    const series: ChartSeries[] = [
        {key: "first", label: a?.label ?? "First", color: "var(--color-emerald-600)"},
        {key: "second", label: b?.label ?? "Second", color: "var(--color-red-500)"},
    ];

    const metric = data.variable.name_en || "value";
    const monthLabel = data.month === "all" || data.month == null
        ? "per month"
        : `in ${MONTH_LONG[Number(data.month) - 1] ?? `month ${data.month}`}`;

    return {
        points,
        series,
        xKey: "month",
        title: `Average ${metric.toLowerCase()} ${monthLabel}`,
        description: `${a?.label ?? "First"} — ${b?.label ?? "Second"}`,
    };
}

export function toComparisonRows(data: CompareResponse): ComparisonOverviewRow[] {
    const {unit} = data.variable;
    return data.sides.map((side) => ({
        label: side.label,
        average: withUnit(side.average, unit),
        minimum: withUnit(side.minimum, unit),
        maximum: withUnit(side.maximum, unit),
        records: side.count == null ? "—" : String(side.count),
    }));
}

export function buildComparisonSummary(data: CompareResponse): string {
    const base = data.sides[data.baseline_index] ?? data.sides[0];
    const other = data.sides.find((_, i) => i !== (data.baseline_index ?? 0)) ?? data.sides[1];
    if (!base || !other) return "Select at least two sides to compare.";

    const unit = data.variable.unit || "";
    const vs = other.vs_baseline;
    const scenario = other.scenario ?? base.scenario;

    if (base.average == null || other.average == null || vs?.difference == null) {
        return `No overlapping data for ${base.label} and ${other.label}. Try different years, a different month, or another scenario.`;
    }

    const direction = vs.difference >= 0 ? "higher" : "lower";
    const abs = withUnit(Math.abs(vs.difference), unit, 2);
    let text = scenario
        ? `Under ${scenario}, the average ${data.variable.name_en.toLowerCase()} in ${other.label} (${withUnit(other.average, unit)}) is ${abs} ${direction} than ${base.label} (${withUnit(base.average, unit)}).`
        : `The average ${data.variable.name_en.toLowerCase()} in ${other.label} (${withUnit(other.average, unit)}) is ${abs} ${direction} than ${base.label} (${withUnit(base.average, unit)}).`;

    if (data.percentage_change_available && vs.percentage_change != null) {
        const pctDir = vs.percentage_change >= 0 ? "increase" : "decrease";
        text += ` That is a ${Math.abs(vs.percentage_change).toFixed(2)}% ${pctDir}.`;
    }

    if (other.trend_per_decade != null) {
        text += ` ${other.label} is changing by ${withUnit(other.trend_per_decade, unit, 2)} per decade.`;
    }

    return text;
}

export function chartScale(values: Array<number | null | undefined>): {domain: [number, number]; ticks: number[]} {
    const nums = values.filter((v): v is number => v != null && Number.isFinite(v));
    const max = nums.length ? Math.max(0, ...nums) : 40;
    const top = max <= 40 ? 40 : Math.ceil(max / 10) * 10;
    const step = top <= 40 ? 10 : top <= 100 ? 20 : 50;
    const ticks = Array.from({length: Math.floor(top / step) + 1}, (_, i) => i * step);
    return {domain: [0, top], ticks};
}

function csvCell(value: string | number | null | undefined): string {
    const s = value == null ? "" : String(value);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadComparisonCsv(data: CompareResponse) {
    const rows: string[][] = [
        ["variable", data.variable.code, data.variable.name_en, data.variable.unit],
        ["month", String(data.month)],
        [],
        ["side", "source", "governorate", "years", "average", "minimum", "maximum", "records", "difference", "percentage_change"],
        ...data.sides.map((side) => [
            side.label,
            side.source,
            side.governorate.name_en,
            `${side.start_year}-${side.end_year}`,
            side.average ?? "",
            side.minimum ?? "",
            side.maximum ?? "",
            side.count ?? "",
            side.vs_baseline?.difference ?? "",
            side.vs_baseline?.percentage_change ?? "",
        ].map(String)),
        [],
        ["month", ...data.sides.map((s) => s.label)],
        ...MONTH_SHORT.map((name, i) => [
            name,
            ...data.sides.map((s) => (s.climatology?.[i] == null ? "" : String(s.climatology[i]))),
        ]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], {type: "text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `climate-comparison-${data.sides[0]?.governorate.code ?? "export"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
