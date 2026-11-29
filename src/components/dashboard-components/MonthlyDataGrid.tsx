"use client";

import {PanelCard} from "@/components/shared-components/ChartCard";
import type {Severity} from "@/lib/dashboard-data";
import {
    formatNumber,
    monthName,
    type MonthlyPoint,
    type OutlierRow,
} from "@/lib/mappers/outlier-alerts";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CELL: Record<Severity, string> = {
    critical: "bg-red-200",
    moderate: "bg-amber-100",
    low: "bg-green-200",
};

interface MonthlyDataGridProps {
    series: MonthlyPoint[];
    outliers: OutlierRow[];
    unit: string;
}

export function MonthlyDataGrid({series, outliers, unit}: MonthlyDataGridProps) {
    const {t} = useLocale();
    const values = new Map(series.map((s) => [`${s.year}-${s.month}`, s.value]));
    const flagged = new Map(outliers.map((o) => [`${o.year}-${o.month}`, o]));
    const years = [...new Set(series.map((s) => s.year))].sort((a, b) => a - b);

    return (
        <PanelCard
            title="Monthly data"
            description={t("Projected values{unit} for each month in the chosen period. Highlighted cells are outliers.", {unit: unit ? ` in ${unit}` : ""})}
            contentClassName="pt-3"
        >
            {years.length === 0 ? (
                <p className="py-2 text-sm text-gray-500">
                    {t("There are no monthly values in this period. Try a wider range of years.")}
                </p>
            ) : (
                <>
                    <div className="max-h-112 overflow-auto rounded-lg border border-gray-300 bg-white">
                        <table className="w-full min-w-176 border-collapse text-xs tabular-nums">
                            <thead>
                            <tr>
                                <th
                                    scope="col"
                                    className="sticky left-0 top-0 z-20 bg-gray-100 px-3 py-2 text-left font-medium text-gray-700"
                                >
                                    {t("Year")}
                                </th>
                                {MONTHS.map((m) => (
                                    <th
                                        key={m}
                                        scope="col"
                                        className="sticky top-0 z-10 bg-gray-100 px-3 py-2 text-right font-medium text-gray-700"
                                    >
                                        {t(m)}
                                    </th>
                                ))}
                            </tr>
                            </thead>
                            <tbody>
                            {years.map((year) => (
                                <tr key={year} className="border-t border-gray-200">
                                    <th
                                        scope="row"
                                        className="sticky left-0 z-10 bg-white px-3 py-1.5 text-left font-medium text-gray-950"
                                    >
                                        {year}
                                    </th>
                                    {MONTHS.map((_, i) => {
                                        const key = `${year}-${i + 1}`;
                                        const value = values.get(key);
                                        const outlier = flagged.get(key);
                                        const label =
                                            value === undefined
                                                ? `${monthName(i + 1)} ${year}: no data`
                                                : `${monthName(i + 1)} ${year}: ${formatNumber(value)} ${unit}`.trim() +
                                                (outlier ? `, ${outlier.severity} outlier` : "");
                                        return (
                                            <td
                                                key={key}
                                                title={label}
                                                aria-label={label}
                                                className={cn(
                                                    "px-3 py-1.5 text-right text-gray-800",
                                                    outlier && `${CELL[outlier.severity]} font-semibold text-gray-950`
                                                )}
                                            >
                                                {value === undefined ? "–" : formatNumber(value)}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600">
                        <span className="flex items-center gap-1.5">
                            <span className="size-3 rounded-sm bg-red-200"/> {t("Critical")} {t("outlier")}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="size-3 rounded-sm bg-amber-100"/> {t("Moderate")} {t("outlier")}
                        </span>
                        <span>{t("– means no data for that month")}</span>
                    </div>
                </>
            )}
        </PanelCard>
    );
}
