"use client";

import {PanelCard} from "@/components/shared-components/ChartCard";
import {Badge} from "@/components/ui/badge";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import type {Severity} from "@/lib/dashboard-data";
import {formatNumber, monthName, type OutlierRow} from "@/lib/mappers/outlier-alerts";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const SEVERITY: Record<Severity, {label: string; className: string}> = {
    critical: {label: "Critical", className: "bg-red-200"},
    moderate: {label: "Moderate", className: "bg-amber-100"},
    low: {label: "Low", className: "bg-green-200"},
};

const signed = (value: number, digits = 3) => (value > 0 ? "+" : "") + formatNumber(value, digits);

interface OutlierTableProps {
    outliers: OutlierRow[];
    unit: string;
}

export function OutlierTable({outliers, unit}: OutlierTableProps) {
    const {t} = useLocale();
    const unitLabel = unit ? ` (${unit})` : "";
    const hasPercent = outliers.some((o) => o.percentDifference !== null);

    return (
        <PanelCard
            title="Outliers"
            description="Exact projected values against the typical value for the same month. Largest difference first."
            contentClassName="pt-2"
        >
            <div className="max-h-96 overflow-y-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t("Month")}</TableHead>
                            <TableHead className="text-right">{t("Projected")}</TableHead>
                            <TableHead className="text-right">{t("Typical")}</TableHead>
                            <TableHead className="text-right">{t("Difference")}{unitLabel}</TableHead>
                            {hasPercent && <TableHead className="text-right">{t("Change")}</TableHead>}
                            <TableHead>{t("Level")}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {outliers.map((o) => (
                            <TableRow key={`${o.year}-${o.month}`}>
                                <TableCell className="whitespace-nowrap font-medium text-gray-950">
                                    {t(monthName(o.month))} {o.year}
                                </TableCell>
                                <TableCell className="text-right tabular-nums">{formatNumber(o.value)}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatNumber(o.expected)}</TableCell>
                                <TableCell className="text-right font-medium tabular-nums">
                                    {signed(o.difference)}
                                </TableCell>
                                {hasPercent && (
                                    <TableCell className="text-right tabular-nums text-gray-600">
                                        {o.percentDifference === null ? "–" : `${signed(o.percentDifference, 1)}%`}
                                    </TableCell>
                                )}
                                <TableCell>
                                    <Badge
                                        variant="secondary"
                                        className={cn(
                                            "rounded-full border-transparent px-2.5 py-0.5 text-xs font-semibold leading-5 text-gray-950",
                                            SEVERITY[o.severity].className
                                        )}
                                    >
                                            {t(SEVERITY[o.severity].label)}
                                    </Badge>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </PanelCard>
    );
}

