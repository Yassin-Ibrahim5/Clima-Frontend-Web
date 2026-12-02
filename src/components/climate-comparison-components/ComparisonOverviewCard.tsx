"use client";

import {Badge} from "@/components/ui/badge";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type {EnhancedComparisonRow} from "@/lib/mappers/comparison";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const headClass = "h-11 px-3 text-xs font-semibold text-gray-600 whitespace-nowrap";
const cellClass = "p-3 text-xs text-foreground whitespace-nowrap";

function SignedValue({
    value,
    formatted,
}: {
    value: number | null;
    formatted: string;
}) {
    if (value == null) return <span className="text-gray-400">—</span>;
    const isPos = value > 0;
    const isNeg = value < 0;
    return (
        <span
            className={cn(
                "inline-block font-medium",
                isPos && "text-rose-600 font-semibold",
                isNeg && "text-sky-600 font-semibold",
                !isPos && !isNeg && "text-gray-700"
            )}
        >
            {formatted}
        </span>
    );
}

export function ComparisonOverviewCard({
    rows,
    variableName,
    unit,
}: {
    rows: EnhancedComparisonRow[];
    variableName?: string;
    unit?: string;
}) {
    const {t} = useLocale();
    return (
        <ProfileCard
            variant="info"
            title="Technical Overview"
            description={
                variableName
                    ? `Detailed statistical breakdown for ${variableName}${unit ? ` (${unit})` : ""}`
                    : "Detailed statistical breakdown for all compared sides"
            }
            className="gap-4 p-5"
            titleClassName="text-xl leading-7 text-foreground font-semibold"
        >
            <div className="max-h-120 border rounded-xl overflow-auto border-gray-200 bg-white shadow-2xs [scrollbar-color:var(--color-gray-400)_transparent] scrollbar-thin">
                <Table>
                    <TableHeader className="sticky top-0 bg-gray-100/95 backdrop-blur-xs z-10 border-b border-gray-200 shadow-2xs">
                        <TableRow className="border-b border-gray-200 hover:bg-transparent">
                            <TableHead className={`${headClass} min-w-44`}>{t("Side")}</TableHead>
                            <TableHead className={headClass}>{t("Source")}</TableHead>
                            <TableHead className={headClass}>{t("Geography Type")}</TableHead>
                            <TableHead className={headClass}>{t("Location")}</TableHead>
                            <TableHead className={headClass}>{t("Period")}</TableHead>
                            <TableHead className={headClass}>{t("Month")}</TableHead>
                            <TableHead className={headClass}>{t("Scenario / Model / Member")}</TableHead>
                            <TableHead className={headClass}>{t("Resolution / Measure")}</TableHead>
                            <TableHead className={headClass}>{t("Data Details")}</TableHead>
                            <TableHead className={`${headClass} font-bold text-gray-900`}>
                                {rows[0]?.aggregation === "Mean annual total"
                                    ? t("Mean annual total")
                                    : rows[0]?.aggregation === "Mean selected-month total"
                                        ? t("Mean selected-month total")
                                        : t("Average value")}
                            </TableHead>
                            <TableHead className={headClass}>{t("Records used / matched")}</TableHead>
                            <TableHead className={headClass}>{t("Min")}</TableHead>
                            <TableHead className={headClass}>{t("Max")}</TableHead>
                            <TableHead className={headClass}>{t("Trend / Dec")}</TableHead>
                            <TableHead className={headClass}>{t("Diff vs Baseline")}</TableHead>
                            <TableHead className={headClass}>{t("% Change")}</TableHead>
                            <TableHead className={headClass}>{t("Diff Range (Ensemble)")}</TableHead>
                            <TableHead className={headClass}>{t("Ensemble")}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((r) => (
                            <TableRow
                                key={r.index}
                                className={cn(
                                    "border-b border-gray-100 hover:bg-gray-50/80 transition-colors",
                                    r.isBaseline && "bg-[#1F9261]/5"
                                )}
                            >
                                <TableCell className={cellClass}>
                                    <div className="flex items-center gap-2">
                                        <span
                                            aria-hidden="true"
                                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                                            style={{backgroundColor: r.color}}
                                        />
                                        <span className="font-semibold text-gray-900">{r.label}</span>
                                        {r.isBaseline && (
                                            <Badge className="bg-[#1F9261] text-white hover:bg-[#1F9261] text-[10px] h-4.5 px-1.5 font-medium">
                                                {t("Baseline")}
                                            </Badge>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className={cellClass}>
                                    <Badge
                                        variant="outline"
                                        className={cn(
                                            "text-[10px] font-medium uppercase tracking-wide",
                                            r.source === "future"
                                                ? "border-amber-400 bg-amber-50 text-amber-800"
                                                : "border-gray-300 bg-gray-50 text-gray-700"
                                        )}
                                    >
                                        {r.source}
                                    </Badge>
                                </TableCell>
                                <TableCell className={cellClass}>{r.geographyType.replaceAll("_", " ")}</TableCell>
                                <TableCell className={cellClass}>{r.governorate}</TableCell>
                                <TableCell className={cellClass}>{r.years}</TableCell>
                                <TableCell className={cellClass}>{r.month}</TableCell>
                                <TableCell className={cellClass}>
                                    {[r.scenario, r.model, r.ensembleMember].filter((value) => value !== "—").join(" · ") || "—"}
                                </TableCell>
                                <TableCell className={cellClass}>{r.temporalResolution} · {r.aggregation}</TableCell>
                                <TableCell className={cellClass}>{r.dataDetails}</TableCell>
                                <TableCell className={`${cellClass} font-bold text-gray-950 text-sm`}>
                                    {r.averageFormatted}
                                </TableCell>
                                <TableCell className={`${cellClass} text-gray-600`}>
                                    {r.excludedCount > 0
                                        ? `${r.usedCount.toLocaleString()} / ${r.count.toLocaleString()}`
                                        : r.usedCount.toLocaleString()}
                                </TableCell>
                                <TableCell className={cellClass}>{r.minFormatted}</TableCell>
                                <TableCell className={cellClass}>{r.maxFormatted}</TableCell>
                                <TableCell className={cellClass}>
                                    <SignedValue value={r.trendPerDecade} formatted={r.trendFormatted} />
                                </TableCell>
                                <TableCell className={cellClass}>
                                    {r.isBaseline ? (
                                        <span className="text-gray-400">—</span>
                                    ) : (
                                        <SignedValue value={r.difference} formatted={r.differenceFormatted} />
                                    )}
                                </TableCell>
                                <TableCell className={cellClass}>
                                    {r.isBaseline ? (
                                        <span className="text-gray-400">—</span>
                                    ) : (
                                        <SignedValue value={r.percentageChange} formatted={r.percentageFormatted} />
                                    )}
                                </TableCell>
                                <TableCell className={`${cellClass} text-gray-600`}>
                                    {r.differenceRange}
                                </TableCell>
                                <TableCell className={cellClass}>
                                    {r.ensembleCount !== "—" ? (
                                        <Badge variant="outline" className="text-[10px] bg-sky-50 text-sky-800 border-sky-300">
                                            {r.ensembleCount}
                                        </Badge>
                                    ) : (
                                        <span className="text-gray-400">—</span>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </ProfileCard>
    );
}
