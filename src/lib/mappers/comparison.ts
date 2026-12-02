import type {FilterOption} from "@/components/shared-components/FilterSelect";
import type {
    CompareOptions,
    CompareRequest,
    CompareResponse,
    CompareSide,
    CompareSource,
    CompareAggregation,
    ProfileReference,
} from "@/lib/api";
import {SIDE_COLORS} from "@/lib/climate-comparison-data";
import {toScenarioOptions} from "@/lib/mappers/profile";

export type PresetType = "periods" | "hist-fut" | "scen" | "months";
export const ALL_COMPARISON_FILTER_VALUE = "__all__";
export interface ComparisonSideForm {
    id: string;
    label: string;
    source: CompareSource;
    geographyType: string; // selected automatically; the user chooses a location only
    geographyCode: string; // empty means unselected; sentinel means all matching locations
    startYear: number;
    endYear: number;
    month: string; // empty until selected, "all", or "1".."12"
    scenarioFamily: string;
    scenario: string;
    modelName: string;
    ensembleMember: string;
    temporalResolution: "" | "monthly" | "daily" | "hourly";
    day: string;
    hour: string;
    dataSource: string;
    dataMode: string;
    futureSource: string;
    dataQuality: string;
    method: string;
}

export interface ComparisonGlobalSettings {
    variable: string;
    aggregation: CompareAggregation;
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
        label: "",
        source: "historical",
        geographyType: "governorate",
        geographyCode: ALL_COMPARISON_FILTER_VALUE,
        startYear: 1991,
        endYear: 2020,
        month: "all",
        scenarioFamily: "",
        scenario: "SSP2-4.5",
        modelName: "",
        ensembleMember: "",
        temporalResolution: "",
        day: "",
        hour: "",
        dataSource: "",
        dataMode: "",
        futureSource: "",
        dataQuality: "",
        method: "",
        ...partial,
        // Every side needs its own identity, including duplicated sides.
        id: createSideId(),
    };
}

export function generatePresetSides(
    preset: PresetType,
    ref?: ProfileReference,
    options?: CompareOptions,
    variableCode?: string
): ComparisonSideForm[] {
    const availableCombinations = (options?.future_combinations ?? []).filter(
        (item) => !variableCode || item.variable === variableCode
    );
    const futureTypes = [...new Set(availableCombinations.map((item) => item.geography_type))];
    const futureGeographyType = futureTypes[0] ?? "governorate";
    const availableScenarios = [...new Set(
        availableCombinations
            .filter((item) => item.geography_type === futureGeographyType)
            .map((item) => item.scenario)
    )];
    const scens = availableScenarios.length
        ? availableScenarios
        : ref?.scenarios?.length ? ref.scenarios : [];
    const scen1 = scens[0] || "SSP2-4.5";
    const scen2 = scens[1] || "SSP5-8.5";
    const combinationForScenario = (scenario: string) => availableCombinations.find(
        (item) => item.scenario === scenario && item.geography_type === futureGeographyType
    );
    const familyForScenario = (scenario: string) => combinationForScenario(scenario)?.scenario_family ?? "";
    const resolutionForScenario = (scenario: string) => {
        const family = familyForScenario(scenario);
        const combinations = availableCombinations.filter(
            (item) => item.scenario === scenario && item.geography_type === futureGeographyType &&
                (!family || item.scenario_family === family)
        );
        return combinations.some((item) => item.temporal_resolution === "monthly")
            ? "monthly"
            : combinations[0]?.temporal_resolution ?? "monthly";
    };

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
                    scenarioFamily: familyForScenario(scen1),
                    scenario: scen1,
                    temporalResolution: resolutionForScenario(scen1),
                }),
            ];

        case "scen":
            return [
                createDefaultSide({
                    label: scen1,
                    source: "future",
                    startYear: futMin,
                    endYear: futMax,
                    scenarioFamily: familyForScenario(scen1),
                    scenario: scen1,
                    temporalResolution: resolutionForScenario(scen1),
                }),
                createDefaultSide({
                    label: scen2,
                    source: "future",
                    startYear: futMin,
                    endYear: futMax,
                    scenarioFamily: familyForScenario(scen2),
                    scenario: scen2,
                    temporalResolution: resolutionForScenario(scen2),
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

export function buildComparisonSideLabel(
    side: ComparisonSideForm
): string {
    const source = side.source === "future" ? "Future" : "Historical";
    const location = !side.geographyCode
        ? "Select location"
        : side.geographyCode === ALL_COMPARISON_FILTER_VALUE ? "All matching locations" : side.geographyCode;
    const years = side.startYear || side.endYear
        ? `${side.startYear || "Select start year"}–${side.endYear || "Select end year"}`
        : "Select years";
    const month = side.month === "all"
        ? "All months"
        : MONTH_LONG[Number(side.month) - 1] || side.month;
    const details = [source, location, years, month || "Select month"];
    if (side.source === "future") {
        if (side.scenario) details.push(side.scenario);
        if (side.temporalResolution) details.push(side.temporalResolution);
        if (side.day) details.push(`Day ${side.day}`);
        if (side.hour) details.push(`Hour ${side.hour}`);
    }
    return details.join(" · ");
}

export function buildDetailedComparisonSideLabel(
    global: ComparisonGlobalSettings,
    side: ComparisonSideForm,
    ref?: ProfileReference
): string {
    const variable = ref?.variables.find((item) => item.code === global.variable)?.name_en || global.variable || "Climate";
    const geography = !side.geographyCode
        ? "Select location"
        : side.geographyCode === ALL_COMPARISON_FILTER_VALUE ? "All matching locations" : side.geographyCode;
    const years = side.startYear || side.endYear
        ? `${side.startYear || "Select start year"}–${side.endYear || "Select end year"}`
        : "Select years";
    const month = side.month === "all"
        ? "All months"
        : side.month ? (MONTH_LONG[Number(side.month) - 1] || String(side.month)) : "Select month";
    const detailedParts = [variable, side.source === "future" ? "Future" : "Historical", geography, years, month];
    if (side.source === "future") {
        if (side.scenario) detailedParts.push(side.scenario);
        if (side.temporalResolution) detailedParts.push(side.temporalResolution);
        if (side.day) detailedParts.push(`Day ${side.day}`);
        if (side.hour) detailedParts.push(`Hour ${side.hour}`);
    }
    if (global.aggregation === "annual_total") detailedParts.push("Annual total");
    return detailedParts.filter(Boolean).join(" · ");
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
        const sideName = buildComparisonSideLabel(s) || `Side ${i + 1}`;
        if (!s.geographyCode) {
            return {error: `${sideName}: Choose a location or all matching locations.`};
        }
        if (!Number.isFinite(s.startYear) || !Number.isFinite(s.endYear) || s.startYear <= 0 || s.endYear <= 0) {
            return {error: `${sideName}: Please choose valid start and end years.`};
        }
        if (s.startYear > s.endYear) {
            return {error: `${sideName}: Start year (${s.startYear}) cannot be greater than end year (${s.endYear}).`};
        }
        if (s.month !== "all" && (!Number.isInteger(Number(s.month)) || Number(s.month) < 1 || Number(s.month) > 12)) {
            return {error: `${sideName}: Select all months or one valid month.`};
        }
        if (s.source === "future" && !s.scenario) {
            return {error: `${sideName}: Scenario is required for future projections.`};
        }
        if (s.source === "future" && !s.temporalResolution) {
            return {error: `${sideName}: Select a resolution for future projections.`};
        }
    }

    const payloadSides: CompareSide[] = sides.map((s, index) => {
        const sideObj: CompareSide = {
            source: s.source,
            years: [Number(s.startYear), Number(s.endYear)],
        };

        sideObj.label = buildComparisonSideLabel(s) || (index === 0 ? "Baseline" : `Side ${index + 1}`);

        sideObj.geography_type = s.geographyType || "governorate";
        sideObj.geography_code = s.geographyCode === ALL_COMPARISON_FILTER_VALUE ? "" : s.geographyCode.trim();
        sideObj.month = s.month === "all" ? "all" : Number(s.month);

        if (s.source === "future") {
            if (s.scenarioFamily) sideObj.scenario_family = s.scenarioFamily;
            sideObj.scenario = s.scenario;
            sideObj.temporal_resolution = s.temporalResolution as NonNullable<CompareSide["temporal_resolution"]>;
            if (s.day) sideObj.day = Number(s.day);
            if (s.hour) sideObj.hour = Number(s.hour);
        }
        return sideObj;
    });

    const req: CompareRequest = {
        variable: global.variable,
        aggregation: global.aggregation,
        sides: payloadSides,
    };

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
    geographyType: string;
    years: string;
    month: string;
    scenario: string;
    model: string;
    ensembleMember: string;
    temporalResolution: string;
    aggregation: string;
    dataDetails: string;
    average: number | null;
    averageFormatted: string;
    count: number;
    usedCount: number;
    excludedCount: number;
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

        const gov = side.geography?.name_en || side.governorate?.name_en || side.geography_code || side.governorate?.code || "All locations";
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
            geographyType: side.geography?.type || side.geography_type || "governorate",
            years,
            month: monthStr,
            scenario: side.source === "future"
                ? (side.scenario_family ? `${side.scenario_family} / ${side.scenario || ""}` : side.scenario || "—")
                : "—",
            model: side.source === "future" ? side.model_name || "All models" : "—",
            ensembleMember: side.source === "future" ? side.ensemble_member || "All members" : "—",
            temporalResolution: side.temporal_resolution || "monthly",
            aggregation: side.aggregation === "annual_total"
                ? side.month === "all" ? "Mean annual total" : "Mean selected-month total"
                : "Average value",
            dataDetails: [side.data_source, side.data_mode, side.data_quality, side.method]
                .filter((value): value is string => Boolean(value))
                .join(" · ") || "All matching sources",
            average: side.average,
            averageFormatted: withUnit(side.average, unit),
            count: side.count,
            usedCount: side.used_count ?? side.count,
            excludedCount: side.excluded_count ?? 0,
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

    const measureFor = (side: CompareResponse["sides"][number]) =>
        data.aggregation === "annual_total"
            ? side.month === "all" ? "mean annual total" : "mean selected-month total"
            : "average";
    parts.push(
        `Baseline (${base.label}): ${measureFor(base)} ${metricName.toLowerCase()} is ${withUnit(base.average, unit)} (${base.start_year}–${base.end_year}).`
    );

    otherSides.forEach((other) => {
        const vb = other.vs_baseline;
        if (!vb || vb.difference == null) {
            parts.push(`${other.label}: No overlapping comparative data.`);
            return;
        }

        const dir = vb.difference >= 0 ? "higher" : "lower";
        const diffAbs = withUnit(Math.abs(vb.difference), unit);
        let statement = `${other.label} has a ${measureFor(other)} of ${withUnit(other.average, unit)}, which is ${diffAbs} ${dir} than baseline`;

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
        ["Month scope", "Selected per side"],
        ["Aggregation", data.aggregation || "average"],
        [],
        [
            "Side Index",
            "Role",
            "Label",
            "Source",
            "Data Source",
            "Data Mode",
            "Data Quality",
            "Method",
            "Geography Type",
            "Location",
            "Start Year",
            "End Year",
            "Month",
            "Scenario Family",
            "Scenario",
            "Model",
            "Ensemble Member",
            "Temporal Resolution",
            "Aggregation",
            "Day",
            "Hour",
            `Average (${unit})`,
            "Matched Count",
            "Used Count",
            "Excluded Count",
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
            side.data_source || "",
            side.data_mode || "",
            side.data_quality || "",
            side.method || "",
            side.geography_type || side.geography?.type || "governorate",
            side.geography?.name_en || side.governorate?.name_en || side.geography_code || side.governorate?.code || "All locations",
            String(side.start_year),
            String(side.end_year),
            String(side.month),
            side.scenario_family || "",
            side.scenario || "",
            side.model_name || "All models",
            side.ensemble_member || "All members",
            side.temporal_resolution || "monthly",
            side.aggregation || data.aggregation || "average",
            side.day != null ? String(side.day) : "",
            side.hour != null ? String(side.hour) : "",
            side.average != null ? String(side.average) : "",
            String(side.count ?? ""),
            String(side.used_count ?? side.count ?? ""),
            String(side.excluded_count ?? 0),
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
