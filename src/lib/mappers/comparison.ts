import type {FilterOption} from "@/components/shared-components/FilterSelect";
import type {
    CompareOptions,
    CompareRequest,
    CompareResponse,
    CompareSide,
    CompareSource,
    MonthParam,
    ProfileReference,
} from "@/lib/api";
import {SIDE_COLORS} from "@/lib/climate-comparison-data";
import {toScenarioOptions} from "@/lib/mappers/profile";

export type PresetType = "periods" | "govs" | "hist-fut" | "scen" | "months";

export interface ComparisonSideForm {
    id: string;
    label: string;
    source: CompareSource;
    governorate: string; // empty means inherit global default
    startYear: number;
    endYear: number;
    month: string; // "" means inherit global month, "all", or "1".."12"
    scenario: string; // for future sides
}

export interface ComparisonGlobalSettings {
    variable: string;
    governorate: string;
    month: string;
}

export const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTH_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

export const fmt = (n: number | null | undefined, digits = 2) =>
    n == null ? "—" : n.toFixed(digits);

export const withUnit = (n: number | null | undefined, unit: string, digits = 2) => {
    if (n == null) return "—";
    return /^[°%]/.test(unit) ? `${fmt(n, digits)}${unit}` : `${fmt(n, digits)} ${unit}`;
};

export const signed = (n: number | null | undefined, unit = "", digits = 2) => {
    if (n == null) return "—";
    const prefix = n > 0 ? "+" : "";
    return /^[°%]/.test(unit)
        ? `${prefix}${fmt(n, digits)}${unit}`
        : `${prefix}${fmt(n, digits)}${unit ? ` ${unit}` : ""}`;
};

let sideIdCounter = 0;
export function createSideId(): string {
    sideIdCounter += 1;
    return `side_${Date.now()}_${sideIdCounter}`;
}

export function createDefaultSide(
    partial?: Partial<ComparisonSideForm>
): ComparisonSideForm {
    return {
        id: createSideId(),
        label: "",
        source: "historical",
        governorate: "",
        startYear: 1991,
        endYear: 2020,
        month: "",
        scenario: "SSP2-4.5",
        ...partial,
    };
}

export function generatePresetSides(
    preset: PresetType,
    ref?: ProfileReference,
    options?: CompareOptions
): ComparisonSideForm[] {
    const scens = ref?.scenarios?.length
        ? ref.scenarios
        : options?.future_combinations?.map((c) => c.scenario).filter(Boolean) ?? [];
    const scen1 = scens[0] || "SSP2-4.5";
    const scen2 = scens[1] || "SSP5-8.5";

    const govs = ref?.governorates ?? [];
    const findGov = (code: string) => govs.find((g) => g.code.toLowerCase() === code.toLowerCase());

    const gov1 = findGov("cairo") || govs[0] || {code: "cairo", name_en: "Cairo"};
    const gov2 = findGov("giza") || govs[1] || {code: "giza", name_en: "Giza"};
    const gov3 = findGov("alexandria") || govs[2] || {code: "alexandria", name_en: "Alexandria"};

    const histMin = ref?.year_ranges?.historical?.min ?? 1991;
    const histMax = ref?.year_ranges?.historical?.max ?? 2020;
    const futMin = ref?.year_ranges?.future?.min ?? 2041;
    const futMax = ref?.year_ranges?.future?.max ?? 2060;

    switch (preset) {
        case "periods":
            return [
                createDefaultSide({
                    label: "1991–2020",
                    source: "historical",
                    startYear: Math.max(histMin, 1991),
                    endYear: Math.min(histMax, 2020),
                }),
                createDefaultSide({
                    label: "2021–2024",
                    source: "historical",
                    startYear: 2021,
                    endYear: 2024,
                }),
            ];

        case "govs":
            return [
                createDefaultSide({
                    governorate: gov1.code,
                    label: gov1.name_en || "Cairo",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                }),
                createDefaultSide({
                    governorate: gov2.code,
                    label: gov2.name_en || "Giza",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                }),
                createDefaultSide({
                    governorate: gov3.code,
                    label: gov3.name_en || "Alexandria",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                }),
            ];

        case "hist-fut":
            return [
                createDefaultSide({
                    label: "Historical 1991–2020",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                }),
                createDefaultSide({
                    label: `Future 2041–2060 (${scen1})`,
                    source: "future",
                    startYear: futMin,
                    endYear: futMax,
                    scenario: scen1,
                }),
            ];

        case "scen":
            return [
                createDefaultSide({
                    label: scen1,
                    source: "future",
                    startYear: futMin,
                    endYear: futMax,
                    scenario: scen1,
                }),
                createDefaultSide({
                    label: scen2,
                    source: "future",
                    startYear: futMin,
                    endYear: futMax,
                    scenario: scen2,
                }),
            ];

        case "months":
            return [
                createDefaultSide({
                    label: "January",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                    month: "1",
                }),
                createDefaultSide({
                    label: "July",
                    source: "historical",
                    startYear: 1991,
                    endYear: 2020,
                    month: "7",
                }),
            ];
    }
}

export function toComparisonScenarioOptions(ref: ProfileReference | undefined): FilterOption[] {
    return ref ? toScenarioOptions(ref) : [];
}

export function toCompareRequest(
    global: ComparisonGlobalSettings,
    sides: ComparisonSideForm[]
): CompareRequest | {error: string} {
    if (!global.variable) {
        return {error: "Please choose a climate variable."};
    }
    if (sides.length < 2) {
        return {error: "At least 2 comparison sides are required."};
    }
    if (sides.length > 8) {
        return {error: "A maximum of 8 comparison sides is supported."};
    }

    for (let i = 0; i < sides.length; i++) {
        const s = sides[i];
        const sideName = s.label || `Side ${i + 1}`;
        if (!Number.isFinite(s.startYear) || !Number.isFinite(s.endYear)) {
            return {error: `${sideName}: Please provide valid start and end years.`};
        }
        if (s.startYear > s.endYear) {
            return {error: `${sideName}: Start year (${s.startYear}) cannot be greater than end year (${s.endYear}).`};
        }
        if (s.source === "future" && !s.scenario) {
            return {error: `${sideName}: Scenario is required for future projections.`};
        }
    }

    const globalMonth: MonthParam =
        global.month === "all" || global.month === "" ? "all" : Number(global.month);

    const payloadSides: CompareSide[] = sides.map((s, index) => {
        const sideObj: CompareSide = {
            source: s.source,
            years: [Number(s.startYear), Number(s.endYear)],
        };

        if (s.label.trim()) {
            sideObj.label = s.label.trim();
        } else {
            sideObj.label = index === 0 ? "Baseline" : `Side ${index + 1}`;
        }

        if (s.governorate) {
            sideObj.governorate = s.governorate;
        }

        if (s.month !== "") {
            sideObj.month = s.month === "all" ? "all" : Number(s.month);
        }

        if (s.source === "future") {
            sideObj.scenario = s.scenario;
        }

        // Note: model_name, data_source, and data_mode are omitted as requested!
        return sideObj;
    });

    const req: CompareRequest = {
        variable: global.variable,
        month: globalMonth,
        sides: payloadSides,
    };

    if (global.governorate) {
        req.governorate = global.governorate;
    }

    return req;
}

export interface ComparisonSeriesMetadata {
    key: string;
    label: string;
    color: string;
    source: CompareSource;
    isBaseline: boolean;
}

export function toAnnualSeriesChartData(data: CompareResponse): {
    points: Array<Record<string, number | null | string>>;
    series: ComparisonSeriesMetadata[];
} {
    const years = Array.from(
        new Set(data.sides.flatMap((s) => (s.series ?? []).map((p) => p.year)))
    ).sort((a, b) => a - b);

    const points = years.map((year) => {
        const row: Record<string, number | null | string> = {year: String(year)};
        data.sides.forEach((s, idx) => {
            const pt = s.series?.find((p) => p.year === year);
            row[`side_${idx}`] = pt != null ? pt.average : null;
        });
        return row;
    });

    const series = data.sides.map((s, idx) => ({
        key: `side_${idx}`,
        label: s.label,
        color: SIDE_COLORS[idx % SIDE_COLORS.length],
        source: s.source,
        isBaseline: idx === data.baseline_index,
    }));

    return {points, series};
}

export function toMonthlyClimatologyChartData(data: CompareResponse): {
    points: Array<Record<string, number | null | string>>;
    series: ComparisonSeriesMetadata[];
} {
    const points = MONTH_SHORT.map((month, i) => {
        const row: Record<string, number | null | string> = {month};
        data.sides.forEach((s, idx) => {
            row[`side_${idx}`] = s.climatology?.[i] ?? null;
        });
        return row;
    });

    const series = data.sides.map((s, idx) => ({
        key: `side_${idx}`,
        label: s.label,
        color: SIDE_COLORS[idx % SIDE_COLORS.length],
        source: s.source,
        isBaseline: idx === data.baseline_index,
    }));

    return {points, series};
}

export function toMonthlyDifferenceChartData(data: CompareResponse): {
    points: Array<Record<string, number | null | string>>;
    series: ComparisonSeriesMetadata[];
} {
    const nonBaseline = data.sides
        .map((s, idx) => ({side: s, originalIndex: idx}))
        .filter((item) => item.originalIndex !== data.baseline_index);

    const points = MONTH_SHORT.map((month, i) => {
        const row: Record<string, number | null | string> = {month};
        nonBaseline.forEach(({side, originalIndex}) => {
            row[`side_${originalIndex}`] = side.vs_baseline?.climatology_difference?.[i] ?? null;
        });
        return row;
    });

    const series = nonBaseline.map(({side, originalIndex}) => ({
        key: `side_${originalIndex}`,
        label: `${side.label} vs Baseline`,
        color: SIDE_COLORS[originalIndex % SIDE_COLORS.length],
        source: side.source,
        isBaseline: false,
    }));

    return {points, series};
}

export interface EnhancedComparisonRow {
    index: number;
    label: string;
    isBaseline: boolean;
    color: string;
    source: CompareSource;
    governorate: string;
    years: string;
    month: string;
    average: number;
    averageFormatted: string;
    count: number;
    minFormatted: string;
    maxFormatted: string;
    trendPerDecade: number | null;
    trendFormatted: string;
    difference: number | null;
    differenceFormatted: string;
    percentageChange: number | null;
    percentageFormatted: string;
    differenceRange: string;
    ensembleCount: string;
    ensemble?: CompareResponse["sides"][number]["ensemble"];
}

export function toEnhancedComparisonRows(data: CompareResponse): EnhancedComparisonRow[] {
    const unit = data.variable.unit || "";
    return data.sides.map((side, i) => {
        const vb = side.vs_baseline;
        const ens = side.ensemble;
        const isBaseline = i === data.baseline_index;
        const color = SIDE_COLORS[i % SIDE_COLORS.length];

        const gov = side.governorate?.name_en || side.governorate?.name_ar || side.governorate?.code || "—";
        const years = `${side.start_year}–${side.end_year}`;
        const monthStr =
            side.month === "all" || side.month == null
                ? "All"
                : (MONTH_SHORT[Number(side.month) - 1] ?? String(side.month));

        const diffRange = vb?.difference_range;
        const diffRangeStr =
            diffRange && typeof diffRange === "object" && "min" in diffRange && "max" in diffRange
                ? `${fmt((diffRange as {min: number; max: number}).min)} → ${fmt((diffRange as {min: number; max: number}).max)}`
                : "—";

        return {
            index: i,
            label: side.label,
            isBaseline,
            color,
            source: side.source,
            governorate: gov,
            years,
            month: monthStr,
            average: side.average,
            averageFormatted: withUnit(side.average, unit),
            count: side.count,
            minFormatted: withUnit(side.minimum, unit),
            maxFormatted: withUnit(side.maximum, unit),
            trendPerDecade: side.trend_per_decade,
            trendFormatted: signed(side.trend_per_decade, unit ? `${unit}/dec` : "/dec"),
            difference: vb?.difference ?? null,
            differenceFormatted: vb ? signed(vb.difference, unit) : "—",
            percentageChange: vb?.percentage_change ?? null,
            percentageFormatted: vb && vb.percentage_change != null ? signed(vb.percentage_change, "%") : "—",
            differenceRange: diffRangeStr,
            ensembleCount: ens ? `${ens.model_count} models` : "—",
            ensemble: ens,
        };
    });
}

export function buildComparisonSummary(data: CompareResponse): string {
    const base = data.sides[data.baseline_index] ?? data.sides[0];
    if (!base) return "Select at least two sides to compare.";

    const unit = data.variable.unit || "";
    const otherSides = data.sides.filter((_, i) => i !== data.baseline_index);
    if (!otherSides.length) return "Add more sides to see comparative analytics.";

    const parts: string[] = [];
    const metricName = data.variable.name_en || data.variable.code;

    parts.push(
        `Baseline (${base.label}): Average ${metricName.toLowerCase()} is ${withUnit(base.average, unit)} (${base.start_year}–${base.end_year}).`
    );

    otherSides.forEach((other) => {
        const vb = other.vs_baseline;
        if (!vb || vb.difference == null) {
            parts.push(`${other.label}: No overlapping comparative data.`);
            return;
        }

        const dir = vb.difference >= 0 ? "higher" : "lower";
        const diffAbs = withUnit(Math.abs(vb.difference), unit);
        let statement = `${other.label} averages ${withUnit(other.average, unit)}, which is ${diffAbs} ${dir} than baseline`;

        if (data.percentage_change_available && vb.percentage_change != null) {
            const pctDir = vb.percentage_change >= 0 ? "increase" : "decrease";
            statement += ` (${Math.abs(vb.percentage_change).toFixed(2)}% ${pctDir})`;
        }
        statement += ".";

        if (other.trend_per_decade != null) {
            statement += ` Decadal trend: ${signed(other.trend_per_decade, unit ? `${unit}/decade` : "/decade")}.`;
        }

        parts.push(statement);
    });

    return parts.join(" ");
}

function csvCell(value: string | number | null | undefined): string {
    const s = value == null ? "" : String(value);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function downloadComparisonCsv(data: CompareResponse) {
    const unit = data.variable.unit || "";
    const rows: string[][] = [
        ["Variable Code", data.variable.code],
        ["Variable Name (EN)", data.variable.name_en],
        ["Unit", unit],
        ["Global Month", String(data.month)],
        [],
        [
            "Side Index",
            "Role",
            "Label",
            "Source",
            "Governorate",
            "Start Year",
            "End Year",
            "Month",
            `Average (${unit})`,
            "Count",
            `Min (${unit})`,
            `Max (${unit})`,
            `Decadal Trend (${unit}/dec)`,
            `Diff vs Baseline (${unit})`,
            "% Change vs Baseline",
            "Ensemble Models",
        ],
        ...data.sides.map((side, i) => [
            String(i + 1),
            i === data.baseline_index ? "Baseline" : "Comparison",
            side.label,
            side.source,
            side.governorate?.name_en || side.governorate?.code || "",
            String(side.start_year),
            String(side.end_year),
            String(side.month),
            side.average != null ? String(side.average) : "",
            String(side.count ?? ""),
            side.minimum != null ? String(side.minimum) : "",
            side.maximum != null ? String(side.maximum) : "",
            side.trend_per_decade != null ? String(side.trend_per_decade) : "",
            side.vs_baseline?.difference != null ? String(side.vs_baseline.difference) : "",
            side.vs_baseline?.percentage_change != null ? String(side.vs_baseline.percentage_change) : "",
            side.ensemble ? `${side.ensemble.model_count} models` : "",
        ]),
        [],
        ["Monthly Climatology", ...data.sides.map((s) => s.label)],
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
    a.download = `climate-comparison-${data.variable.code}-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
