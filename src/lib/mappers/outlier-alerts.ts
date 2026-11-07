import type {FutureClimateObservation} from "@/lib/api/types";
import type {AlertItem, Severity} from "@/lib/dashboard-data";
import {findOutliers} from "@/lib/stats";

/** Variables where only "wetter than usual" is worth an alert. */
const RAIN_CODES = ["pre", "pr"];
const MAX_ALERTS = 10;

export const monthName = (month: number) =>
    new Date(2000, month - 1, 1).toLocaleString("en", {month: "long"});

/** Rounds to `digits` decimals and drops trailing zeros, e.g. 28.531, 7.7, 0. */
export const formatNumber = (value: number, digits = 3) => String(Number(value.toFixed(digits)));

const signed = (value: number) => (value > 0 ? "+" : "") + formatNumber(value);

const withUnit = (text: string, unit: string) => {
    const tight = !unit || unit.startsWith("°") || unit === "%";
    return `${text}${tight ? "" : " "}${unit}`;
};

/** One unusual month, with the exact numbers behind it. */
export interface OutlierRow {
    year: number;
    month: number;
    value: number;
    /** The typical value for that calendar month across all projected years. */
    expected: number;
    /** value - expected, in the metric's own unit. */
    difference: number;
    /** Only set for metrics where a percentage makes sense (not temperatures). */
    percentDifference: number | null;
    score: number;
    severity: Severity;
    direction: "high" | "low";
}

export interface MonthlyPoint {
    year: number;
    month: number;
    value: number;
}

export interface OutlierResult {
    /** The largest outliers, written up as alerts. */
    alerts: AlertItem[];
    /** Every outlier in the chosen period, largest difference first. */
    outliers: OutlierRow[];
    /** The monthly values inside the chosen period. */
    series: MonthlyPoint[];
    unit: string;
    /** How many distinct years the "typical" values were worked out from. */
    yearsUsed: number;
}

const toAlert = (o: OutlierRow, variable: string, unit: string, isRain: boolean): AlertItem => {
    const word = o.direction === "high" ? (isRain ? "wet" : "high") : "low";
    return {
        id: `${variable}-${o.year}-${o.month}`,
        title: `${monthName(o.month)} ${o.year}: unusually ${word}`,
        severity: o.severity,
        description:
            `Projected at ${withUnit(formatNumber(o.value), unit)}, against a typical ` +
            `${withUnit(formatNumber(o.expected), unit)} for ${monthName(o.month)} ` +
            `(${withUnit(signed(o.difference), unit)}).`,
    };
};

/**
 * Finds unusual months in a projected series.
 *
 * - Each month is compared only with the same calendar month in other years
 *   (March against other Marches), so seasons don't trigger alerts.
 * - "Typical" is worked out from the whole series; `from`/`to` only decide which
 *   results are shown.
 * - Outliers are ranked by how far the value is from typical, in the metric's own unit.
 */
export function buildMonthlyOutliers(
    rows: FutureClimateObservation[],
    from: number,
    to: number,
    variable: string
): OutlierResult {
    // 1. Clean up. Keep monthly rows with a real value, and average any duplicates
    //    for the same year and month.
    const sums = new Map<string, {year: number; month: number; total: number; count: number}>();
    let unit = "";
    for (const r of rows) {
        if (r.day != null || r.hour != null) continue;
        if (!Number.isFinite(r.value) || r.month < 1 || r.month > 12) continue;
        if (r.unit) unit = r.unit;
        const key = `${r.year}-${r.month}`;
        const entry = sums.get(key) ?? {year: r.year, month: r.month, total: 0, count: 0};
        entry.total += r.value;
        entry.count += 1;
        sums.set(key, entry);
    }
    const all: MonthlyPoint[] = [...sums.values()].map((e) => ({
        year: e.year,
        month: e.month,
        value: e.total / e.count,
    }));

    // 2. Look for outliers within each calendar month.
    const isRain = RAIN_CODES.includes(variable);
    const isTemperature = unit.startsWith("°");
    const found: OutlierRow[] = [];

    for (let month = 1; month <= 12; month++) {
        const points = all
            .filter((s) => s.month === month)
            .map((s) => ({key: String(s.year), value: s.value}));

        for (const o of findOutliers(points)) {
            const year = Number(o.key);
            if (year < from || year > to) continue;
            if (isRain && o.direction === "low") continue;

            const difference = o.value - o.expected;
            found.push({
                year,
                month,
                value: o.value,
                expected: o.expected,
                difference,
                percentDifference:
                    o.expected !== 0 && !isTemperature ? (difference / Math.abs(o.expected)) * 100 : null,
                score: o.score,
                severity: o.severity,
                direction: o.direction,
            });
        }
    }

    found.sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));

    return {
        alerts: found.slice(0, MAX_ALERTS).map((o) => toAlert(o, variable, unit, isRain)),
        outliers: found,
        series: all
            .filter((s) => s.year >= from && s.year <= to)
            .sort((a, b) => a.year - b.year || a.month - b.month),
        unit,
        yearsUsed: new Set(all.map((s) => s.year)).size,
    };
}
