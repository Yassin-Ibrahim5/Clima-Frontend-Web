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
    MONTH_OPTIONS,
    scenarioFamily,
    scenarioOptions,
    type MapQuery,
    type RawPoint,
} from "./climate-map";
import { toVariableOptions, yearRangesOf } from "./profile";
import {translate, type Locale} from "@/lib/i18n/messages";

// ---- Config --------------------------------------------------------------------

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
    combos: FutureScenario[],
    historicalYears: number[] = [],
): DashboardFilters {
    const ranges = yearRangesOf(ref);
    const monthlyCombos = combos.filter((combo) => combo.temporal_resolution === "monthly");
    const scenarios = scenarioOptions(monthlyCombos);
    return {
        climateMetric: ref.variables.find((v) => v.code === "tmp")?.code ?? ref.variables[0]?.code ?? "",
        scenario: scenarios.find((s) => s.value === "SSP2-4.5")?.value ?? scenarios[0]?.value ?? "",
        referenceYear: historicalYears.length ? String(Math.max(...historicalYears)) : "",
        projectionYear: String(clamp(2050, ranges.future.min, ranges.future.max)),
        month: "7", // July: the peak of the heat season
    };
}

export function buildDashboardFilterConfigs(
    ref: ProfileReference | undefined,
    combos: FutureScenario[],
    futureYears: number[] = [],
    futureYearsLoading = false,
    historicalYears: number[] = [],
    historicalYearsLoading = false,
    locale: Locale = "en",
): FilterConfig[] {
    const monthlyCombos = combos.filter((combo) => combo.temporal_resolution === "monthly");
    return [
        { id: "climateMetric", label: "Climate Metric", options: ref ? toVariableOptions(ref, locale) : [] },
        { id: "scenario", label: "Scenario", options: scenarioOptions(monthlyCombos) },
        {
            id: "referenceYear",
            label: "Reference Year",
            options: [...historicalYears].sort((a, b) => a - b).map((year) => ({value: String(year), label: String(year)})),
            disabled: historicalYearsLoading || historicalYears.length === 0,
        },
        {
            id: "projectionYear",
            label: "Projection Year",
            options: futureYears.map((year) => ({ value: String(year), label: String(year) })),
            disabled: futureYearsLoading || futureYears.length === 0,
        },
        { id: "month", label: "Month", options: MONTH_OPTIONS },
    ];
}

/** The historical baseline and future projection selected on the dashboard. */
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
    const baseline: MapQuery | null = f.referenceYear ? {
        ...common,
        dataType: "historical",
        variable: f.climateMetric,
        year: Number(f.referenceYear),
    } : null;
    const future: MapQuery = {
        ...common,
        dataType: "future",
        variable: f.climateMetric,
        year: Number(f.projectionYear),
    };
    return { baseline, future };
}

// ---- Cards -----------------------------------------------------------------------

const round1 = (n: number) => Math.round(n * 10) / 10;
const toneFor = (ratio: number): Tone => (ratio >= 0.66 ? "danger" : ratio >= 0.33 ? "warning" : "success");
const toneForPriority = (rank: number, total: number): Tone =>
    rank < Math.ceil(total / 3) ? "danger" : rank < Math.ceil((2 * total) / 3) ? "warning" : "success";

/** Risk layers per sector, most layers first. */
export function toSectorRisks(layers: RiskLayerSummary[], limit = 6, locale: Locale = "en"): SectorRisk[] {
    const bySector = new Map<string, SectorRisk>();
    for (const l of layers) {
        const row = bySector.get(l.sector_code);
        if (row) row.layers += 1;
        else bySector.set(l.sector_code, {
            name: locale === "ar"
                ? l.sector_name_ar || l.sector_name_en
                : locale === "fr"
                    ? l.sector_name_fr || translate(locale, l.sector_name_en)
                    : l.sector_name_en || l.sector_code,
            layers: 1,
        });
    }
    return [...bySector.values()].sort((a, b) => b.layers - a.layers).slice(0, limit);
}

export const countSectors = (layers: RiskLayerSummary[]) =>
    new Set(layers.map((l) => l.sector_code)).size;

/** Rank governorates by the selected future climate metric's projected value. */
export function toPriorityGovernorates(points: RawPoint[] | undefined, limit = 6, locale: Locale = "en"): GovernorateRisk[] {
    const top = [...(points ?? [])].sort((a, b) => b.value - a.value).slice(0, limit);
    return top.map((p, index) => ({
        name: locale === "ar" ? p.name_ar || p.name_en : locale === "fr" ? p.name_fr || p.name_en : p.name_en,
        risks: round1(p.value),
        tone: toneForPriority(index, top.length),
    }));
}

/** Change per governorate = future map value − historical map value. */
export function toClimateChanges(
    baseline: RawPoint[] | undefined,
    future: RawPoint[] | undefined,
    limit = 4,
    locale: Locale = "en",
): ClimateChange[] {
    if (!baseline || !future) return [];
    const before = new Map(baseline.map((p) => [p.code, p]));

    const rows = future
        .flatMap((f) => {
            const b = before.get(f.code);
            return b ? [{ code: f.code, name: locale === "ar" ? f.name_ar || f.name_en : locale === "fr" ? f.name_fr || f.name_en : f.name_en, from: b.value, to: f.value, unit: f.unit }] : [];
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

/** Derived client-side from the selected future metric: show the three highest projected values. */
export function buildAlerts(
    points: RawPoint[] | undefined,
    ctx: { year: number; month: number; scenario: string; metric: string },
    locale: Locale = "en",
): AlertItem[] {
    const ranked = [...(points ?? [])]
        .filter((p) => Number.isFinite(p.value))
        .sort((a, b) => b.value - a.value)
        .slice(0, 3);
    return ranked
        .map((p, index) => {
            const name = locale === "ar" ? p.name_ar || p.name_en : locale === "fr" ? p.name_fr || p.name_en : p.name_en;
            const severity: Severity = index === 0 ? "critical" : index === 1 ? "moderate" : "low";
            return {
                id: `projection-${p.code}`,
                title: translate(locale, "{metric} priority - {name}", {metric: ctx.metric, name}),
                severity,
                description: translate(locale, "Projected {value} {unit} in {month} {year} under {scenario}.", {
                    value: round1(p.value),
                    unit: p.unit,
                    month: new Intl.DateTimeFormat(locale, {month: "long", timeZone: "UTC"}).format(new Date(Date.UTC(2020, ctx.month - 1, 1))),
                    year: ctx.year,
                    scenario: ctx.scenario,
                }),
            };
        });
}
