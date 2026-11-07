import type {Severity} from "@/lib/dashboard-data";

export interface Point {
    key: string;
    value: number;
}

export interface Outlier extends Point {
    /** The typical (median) value the point was compared with. */
    expected: number;
    /** Modified z-score. The sign shows the direction. */
    score: number;
    direction: "high" | "low";
    severity: Severity;
}

const median = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Finds points that sit far from the typical value, using the modified z-score
 * (median and MAD). Unlike a plain mean/standard-deviation z-score, a single huge
 * value can't hide itself, which matters for skewed data like rainfall.
 *
 * - `cutoff`: 3.5 is the usual convention for "outlier".
 * - `minPoints`: with fewer points the statistics mean nothing, so nothing is returned.
 * - A MAD of 0 (nearly identical values, e.g. a month that is always 0 mm) can't be
 *   divided by, so that group is skipped.
 */
export function findOutliers(points: Point[], minPoints = 10, cutoff = 3.5): Outlier[] {
    if (points.length < minPoints) return [];

    const values = points.map((p) => p.value);
    const typical = median(values);
    const mad = median(values.map((v) => Math.abs(v - typical)));
    if (mad === 0) return [];

    return points.flatMap((p): Outlier[] => {
        const score = (0.6745 * (p.value - typical)) / mad;
        if (Math.abs(score) < cutoff) return [];
        return [
            {
                ...p,
                expected: typical,
                score,
                direction: score > 0 ? "high" : "low",
                severity: Math.abs(score) >= 6 ? "critical" : "moderate",
            },
        ];
    });
}
