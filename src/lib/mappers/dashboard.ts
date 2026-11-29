import type { FutureScenario, ProfileReference, RiskLayerSummary } from "@/lib/api";
import type { FilterConfig } from "@/components/shared-components/FilterSelect";
import type {
    AlertItem,
    ClimateChange,
    GovernorateRisk,
    SectorRisk,
    Severity,
    Tone,
} from "@/lib/dashboard-data";
import {
    MONTH_NAMES,
    MONTH_OPTIONS,
    scenarioFamily,
    scenarioOptions,
    type MapQuery,
    type RawPoint,
} from "./climate-map";
import { toVariableOptions, toYearOptions, yearRangesOf } from "./profile";

// ---- Config --------------------------------------------------------------------

/** Heat days are counted on a max-temperature variable. */
export const HEAT_VARIABLE = "tmx";
/** °C — the API's default threshold, so it isn't sent. */
export const HEAT_THRESHOLD = 40;

/** Days above the threshold in the chosen month that trigger each alert level. */
const ALERT_CRITICAL_DAYS = 10;
const ALERT_MODERATE_DAYS = 3;

// ---- Filters --------------------------------------------------------------------

export type DashboardFilters = {
    climateMetric: string;
    scenario: string;
    referenceYear: string;
    projectionYear: string;
    month: string;
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function defaultDashboardFilters(
    ref: ProfileReference,
    combos: FutureScenario[]
): DashboardFilters {
    const ranges = yearRangesOf(ref);
    const monthlyCombos = combos.filter((combo) => combo.temporal_resolution === "monthly");
    const scenarios = scenarioOptions(monthlyCombos);
    return {
        climateMetric: ref.variables.find((v) => v.code === "tmp")?.code ?? ref.variables[0]?.code ?? "",
        scenario: scenarios.find((s) => s.value === "SSP2-4.5")?.value ?? scenarios[0]?.value ?? "",
        referenceYear: String(ranges.historical.max),
        projectionYear: String(clamp(2050, ranges.future.min, ranges.future.max)),
        month: "7", // July: the peak of the heat season
    };
}

export function buildDashboardFilterConfigs(
    ref: ProfileReference | undefined,
    combos: FutureScenario[],
    futureYears: number[] = [],
    futureYearsLoading = false,
): FilterConfig[] {
    const ranges = yearRangesOf(ref);
    const monthlyCombos = combos.filter((combo) => combo.temporal_resolution === "monthly");
    return [
        { id: "climateMetric", label: "Climate Metric", options: ref ? toVariableOptions(ref) : [] },
        { id: "scenario", label: "Scenario", options: scenarioOptions(monthlyCombos) },
        { id: "referenceYear", label: "Reference Year", options: toYearOptions(ranges.historical) },
        {
            id: "projectionYear",
            label: "Projection Year",
            options: futureYears.map((year) => ({ value: String(year), label: String(year) })),
            disabled: futureYearsLoading || futureYears.length === 0,
        },
        { id: "month", label: "Month", options: MONTH_OPTIONS },
    ];
}

/** The three map requests the dashboard is built from. */
export function toDashboardQueries(f: DashboardFilters, combos: FutureScenario[]) {
    const month = Number(f.month);
    const common = {
        geography: "governorate" as const,
        month,
        scenario: f.scenario,
        scenarioFamily: scenarioFamily(
            combos.filter((combo) => combo.temporal_resolution === "monthly"),
            f.scenario,
        ),
        resolution: "monthly" as const,
    };
    const baseline: MapQuery = {
        ...common,
        dataType: "historical",
        variable: f.climateMetric,
        year: Number(f.referenceYear),
    };
    const future: MapQuery = {
        ...common,
        dataType: "future",
        variable: f.climateMetric,
        year: Number(f.projectionYear),
    };
    const heat: MapQuery = {
        ...common,
        dataType: "heat",
        variable: HEAT_VARIABLE,
        year: Number(f.projectionYear),
    };
    return { baseline, future, heat };
}

// ---- Cards -----------------------------------------------------------------------

const round1 = (n: number) => Math.round(n * 10) / 10;
const toneFor = (ratio: number): Tone => (ratio >= 0.66 ? "danger" : ratio >= 0.33 ? "warning" : "success");
const toneForHeatDays = (days: number): Tone =>
    days >= ALERT_CRITICAL_DAYS ? "danger" : days >= ALERT_MODERATE_DAYS ? "warning" : "success";

/** Risk layers per sector, most layers first. */
export function toSectorRisks(layers: RiskLayerSummary[], limit = 6): SectorRisk[] {
    const bySector = new Map<string, SectorRisk>();
    for (const l of layers) {
        const row = bySector.get(l.sector_code);
        if (row) row.layers += 1;
        else bySector.set(l.sector_code, { name: l.sector_name_en || l.sector_code, layers: 1 });
    }
    return [...bySector.values()].sort((a, b) => b.layers - a.layers).slice(0, limit);
}

export const countSectors = (layers: RiskLayerSummary[]) =>
    new Set(layers.map((l) => l.sector_code)).size;

/**
 * PROXY: the API has no per-governorate risk counts, so governorates are ranked
 * by projected days above the heat threshold. Swap this function to change the metric.
 */
export function toPriorityGovernorates(heat: RawPoint[] | undefined, limit = 6): GovernorateRisk[] {
    const top = [...(heat ?? [])].sort((a, b) => b.value - a.value).slice(0, limit);
    return top.map((p) => ({
        name: p.name_en,
        risks: Math.round(p.value),
        tone: toneForHeatDays(p.value),
    }));
}

/** Change per governorate = future map value − historical map value. */
export function toClimateChanges(
    baseline: RawPoint[] | undefined,
    future: RawPoint[] | undefined,
    limit = 4
): ClimateChange[] {
    if (!baseline || !future) return [];
    const before = new Map(baseline.map((p) => [p.code, p]));

    const rows = future
        .flatMap((f) => {
            const b = before.get(f.code);
            return b ? [{ code: f.code, name: f.name_en, from: b.value, to: f.value, unit: f.unit }] : [];
        })
        .map((r) => ({ ...r, delta: r.to - r.from }))
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
        .slice(0, limit);

    const max = Math.abs(rows[0]?.delta ?? 0);
    return rows.map((r) => {
        const ratio = max > 0 ? Math.abs(r.delta) / max : 0;
        return {
            id: r.code,
            governorate: r.name,
            from: round1(r.from),
            to: round1(r.to),
            delta: round1(r.delta),
            progress: Math.round(ratio * 100),
            tone: toneFor(ratio),
            unit: r.unit,
        };
    });
}

/** DERIVED client-side (there is no alerts endpoint): extreme-heat warnings for the top governorates. */
export function buildAlerts(
    priority: GovernorateRisk[],
    ctx: { year: number; month: number; scenario: string }
): AlertItem[] {
    return priority
        .filter((p) => p.risks > 0)
        .slice(0, 3)
        .map((p) => {
            const severity: Severity =
                p.risks >= ALERT_CRITICAL_DAYS ? "critical" : p.risks >= ALERT_MODERATE_DAYS ? "moderate" : "low";
            return {
                id: `heat-${p.name}`,
                title: `Extreme Heat - ${p.name}`,
                severity,
                description: `${p.name} is projected to see ${p.risks} day${p.risks === 1 ? "" : "s"} above ${HEAT_THRESHOLD}°C in ${MONTH_NAMES[ctx.month - 1]} ${ctx.year} under ${ctx.scenario}.`,
            };
        });
}
