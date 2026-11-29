"use client";

import {useMemo, useState} from "react";
import {
    CartesianGrid,
    Line,
    LineChart,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import type {CompareResponse} from "@/lib/api";
import {
    toAnnualSeriesChartData,
    toMonthlyClimatologyChartData,
    toMonthlyDifferenceChartData,
    type ComparisonSeriesMetadata,
} from "@/lib/mappers/comparison";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

interface ChartTooltipPayload {
    dataKey?: string;
    value?: number | null;
    color?: string;
}

interface CustomTooltipProps {
    active?: boolean;
    payload?: ChartTooltipPayload[];
    label?: string;
    unit?: string;
    seriesMap: Record<string, ComparisonSeriesMetadata>;
    isDifference?: boolean;
}

function CustomComparisonTooltip({
    active,
    payload,
    label,
    unit,
    seriesMap,
    isDifference = false,
}: CustomTooltipProps) {
    if (!active || !payload || !payload.length) return null;

    const validItems = payload.filter((p) => p.value != null);
    if (!validItems.length) return null;

    return (
        <div className="rounded-xl border border-gray-200 bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur-xs text-xs">
            <p className="font-semibold text-gray-900 border-b border-gray-100 pb-1.5 mb-1.5">
                {label}
            </p>
            <div className="flex flex-col gap-1.5">
                {validItems.map((item) => {
                    const meta = item.dataKey ? seriesMap[item.dataKey] : undefined;
                    const val = item.value as number;
                    const sign = isDifference && val > 0 ? "+" : "";
                    const formatted = `${sign}${val.toFixed(2)}${unit ? ` ${unit}` : ""}`;

                    return (
                        <div key={item.dataKey} className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-1.5">
                                <span
                                    className="h-2 w-2 rounded-full shrink-0"
                                    style={{backgroundColor: meta?.color || item.color}}
                                />
                                <span className="text-gray-700 font-medium truncate max-w-44">
                                    {meta?.label || item.dataKey}
                                </span>
                            </div>
                            <span
                                className={cn(
                                    "font-mono font-semibold",
                                    isDifference
                                        ? val > 0
                                            ? "text-rose-600"
                                            : val < 0
                                            ? "text-sky-600"
                                            : "text-gray-800"
                                        : "text-gray-900"
                                )}
                            >
                                {formatted}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ChartLegend({series}: {series: ComparisonSeriesMetadata[]}) {
    const {t} = useLocale();
    return (
        <div className="flex flex-wrap items-center gap-3 pt-3 mt-1 border-t border-gray-100 text-xs">
            {series.map((s) => (
                <div key={s.key} className="flex items-center gap-1.5">
                    <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{backgroundColor: s.color}}
                    />
                    <span className="text-gray-600 text-[11px] truncate max-w-36">
                        {s.label}
                    </span>
                    {s.isBaseline && (
                        <span className="text-[10px] text-[#1F9261] font-semibold">({t("Baseline")})</span>
                    )}
                </div>
            ))}
        </div>
    );
}

function computeDomain(
    data: Array<Record<string, number | null | string>>,
    keys: string[],
    includeZero = false
): [number, number] {
    const values: number[] = [];
    data.forEach((row) => {
        keys.forEach((k) => {
            const v = row[k];
            if (typeof v === "number" && Number.isFinite(v)) {
                values.push(v);
            }
        });
    });

    if (!values.length) return includeZero ? [-5, 5] : [0, 40];

    let min = Math.min(...values);
    let max = Math.max(...values);
    if (includeZero) {
        min = Math.min(min, 0);
        max = Math.max(max, 0);
    }

    if (min === max) {
        min -= 1;
        max += 1;
    }

    const padding = (max - min) * 0.1;
    return [Math.floor((min - padding) * 10) / 10, Math.ceil((max + padding) * 10) / 10];
}

type ViewTab = "all" | "climatology" | "annual" | "difference";

export function ComparisonChartsSection({
    data,
    unit = "",
    variableName = "Value",
}: {
    data: CompareResponse;
    unit?: string;
    variableName?: string;
}) {
    const {t} = useLocale();
    const [activeTab, setActiveTab] = useState<ViewTab>("all");

    const annualData = useMemo(() => toAnnualSeriesChartData(data), [data]);
    const climatologyData = useMemo(() => toMonthlyClimatologyChartData(data), [data]);
    const differenceData = useMemo(() => toMonthlyDifferenceChartData(data), [data]);

    const annualSeriesMap = useMemo(
        () => Object.fromEntries(annualData.series.map((s) => [s.key, s])),
        [annualData.series]
    );
    const climatologySeriesMap = useMemo(
        () => Object.fromEntries(climatologyData.series.map((s) => [s.key, s])),
        [climatologyData.series]
    );
    const differenceSeriesMap = useMemo(
        () => Object.fromEntries(differenceData.series.map((s) => [s.key, s])),
        [differenceData.series]
    );

    const annualKeys = useMemo(() => annualData.series.map((s) => s.key), [annualData.series]);
    const climatologyKeys = useMemo(
        () => climatologyData.series.map((s) => s.key),
        [climatologyData.series]
    );
    const differenceKeys = useMemo(
        () => differenceData.series.map((s) => s.key),
        [differenceData.series]
    );

    const annualDomain = useMemo(
        () => computeDomain(annualData.points, annualKeys),
        [annualData.points, annualKeys]
    );
    const climatologyDomain = useMemo(
        () => computeDomain(climatologyData.points, climatologyKeys),
        [climatologyData.points, climatologyKeys]
    );
    const differenceDomain = useMemo(
        () => computeDomain(differenceData.points, differenceKeys, true),
        [differenceData.points, differenceKeys]
    );

    const annualChart = (
        <ProfileCard
            variant="chart"
            title={data.aggregation === "annual_total" ? "Annual Total Series" : "Annual Average Series"}
            description={
                data.aggregation === "annual_total"
                    ? `Yearly accumulated ${variableName.toLowerCase()}`
                    : `Long-term historical & projected average of ${variableName.toLowerCase()}`
            }
            className="flex flex-col justify-between"
        >
            <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={annualData.points} margin={{top: 10, right: 12, left: -16, bottom: 0}}>
                        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                        <XAxis
                            dataKey="year"
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            tickMargin={8}
                        />
                        <YAxis
                            domain={annualDomain}
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            unit={unit ? ` ${unit}` : ""}
                        />
                        <Tooltip
                            content={
                                <CustomComparisonTooltip
                                    unit={unit}
                                    seriesMap={annualSeriesMap}
                                />
                            }
                        />
                        {annualData.series.map((s) => (
                            <Line
                                key={s.key}
                                type="monotone"
                                dataKey={s.key}
                                stroke={s.color}
                                strokeWidth={s.isBaseline ? 2.5 : 2}
                                dot={{r: 2, fill: s.color}}
                                activeDot={{r: 5}}
                                connectNulls={false}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <ChartLegend series={annualData.series} />
        </ProfileCard>
    );

    const climatologyChart = (
        <ProfileCard
            variant="chart"
            title="Monthly Climatology"
            description={t("Monthly seasonal cycle of {variable}", {variable: variableName.toLowerCase()})}
            className="flex flex-col justify-between"
        >
            <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={climatologyData.points} margin={{top: 10, right: 12, left: -16, bottom: 0}}>
                        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                        <XAxis
                            dataKey="month"
                            tickFormatter={(month: string) => t(month)}
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            tickMargin={8}
                        />
                        <YAxis
                            domain={climatologyDomain}
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            unit={unit ? ` ${unit}` : ""}
                        />
                        <Tooltip
                            content={
                                <CustomComparisonTooltip
                                    unit={unit}
                                    seriesMap={climatologySeriesMap}
                                />
                            }
                        />
                        {climatologyData.series.map((s) => (
                            <Line
                                key={s.key}
                                type="monotone"
                                dataKey={s.key}
                                stroke={s.color}
                                strokeWidth={s.isBaseline ? 2.5 : 2}
                                dot={{r: 2.5, fill: s.color}}
                                activeDot={{r: 5}}
                                connectNulls={false}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <ChartLegend series={climatologyData.series} />
        </ProfileCard>
    );

    const differenceChart = (
        <ProfileCard
            variant="chart"
            title="Climatology Difference vs Baseline"
            description={t("Monthly anomaly relative to baseline side (Jan–Dec)")}
            className="flex flex-col justify-between"
        >
            <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={differenceData.points} margin={{top: 10, right: 12, left: -16, bottom: 0}}>
                        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                        <XAxis
                            dataKey="month"
                            tickFormatter={(month: string) => t(month)}
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            tickMargin={8}
                        />
                        <YAxis
                            domain={differenceDomain}
                            tickLine={false}
                            axisLine={false}
                            tick={{fontSize: 11, fill: "var(--muted-foreground)"}}
                            unit={unit ? ` ${unit}` : ""}
                        />
                        <ReferenceLine y={0} stroke="#94A3B8" strokeDasharray="4 4" strokeWidth={1.5} />
                        <Tooltip
                            content={
                                <CustomComparisonTooltip
                                    unit={unit}
                                    seriesMap={differenceSeriesMap}
                                    isDifference
                                />
                            }
                        />
                        {differenceData.series.map((s) => (
                            <Line
                                key={s.key}
                                type="monotone"
                                dataKey={s.key}
                                stroke={s.color}
                                strokeWidth={2}
                                dot={{r: 2.5, fill: s.color}}
                                activeDot={{r: 5}}
                                connectNulls={false}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <ChartLegend series={differenceData.series} />
        </ProfileCard>
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl w-fit">
                    <button
                        type="button"
                        onClick={() => setActiveTab("all")}
                        className={cn(
                            "px-3 py-1 text-xs font-medium rounded-lg transition-all",
                            activeTab === "all"
                                ? "bg-white text-gray-950 shadow-2xs font-semibold"
                                : "text-gray-600 hover:text-gray-950"
                        )}
                    >
                        All 3 Charts
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("climatology")}
                        className={cn(
                            "px-3 py-1 text-xs font-medium rounded-lg transition-all",
                            activeTab === "climatology"
                                ? "bg-white text-gray-950 shadow-2xs font-semibold"
                                : "text-gray-600 hover:text-gray-950"
                        )}
                    >
                        Monthly Climatology
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("annual")}
                        className={cn(
                            "px-3 py-1 text-xs font-medium rounded-lg transition-all",
                            activeTab === "annual"
                                ? "bg-white text-gray-950 shadow-2xs font-semibold"
                                : "text-gray-600 hover:text-gray-950"
                        )}
                    >
                        Annual Trend
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("difference")}
                        className={cn(
                            "px-3 py-1 text-xs font-medium rounded-lg transition-all",
                            activeTab === "difference"
                                ? "bg-white text-gray-950 shadow-2xs font-semibold"
                                : "text-gray-600 hover:text-gray-950"
                        )}
                    >
                        Difference vs Baseline
                    </button>
                </div>
            </div>

            {activeTab === "all" && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    {climatologyChart}
                    {annualChart}
                    {differenceChart}
                </div>
            )}

            {activeTab === "climatology" && (
                <div className="w-full">{climatologyChart}</div>
            )}

            {activeTab === "annual" && (
                <div className="w-full">{annualChart}</div>
            )}

            {activeTab === "difference" && (
                <div className="w-full">{differenceChart}</div>
            )}
        </div>
    );
}
