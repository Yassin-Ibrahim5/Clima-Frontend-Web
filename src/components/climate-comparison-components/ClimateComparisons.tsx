"use client";

import {useEffect, useMemo, useState} from "react";
import {Download} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import type {FilterConfig} from "@/components/shared-components/FilterBar";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {FilterSelect} from "@/components/shared-components/FilterSelect";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import {PeriodRange} from "@/components/climate-profile-components/PeriodRange";
import {TemperatureLineChart} from "@/components/climate-profile-components/TemperatureLineChart";
import {ComparisonAnalyticsCard} from "@/components/climate-comparison-components/ComparisonAnalyticsCard";
import {ComparisonOverviewCard} from "@/components/climate-comparison-components/ComparisonOverviewCard";
import {useClimateCompare, useCompareOptions} from "@/hooks/use-climate-comparison";
import {useProfileReference} from "@/hooks/use-climate-profile";
import {COMPARISON_TYPES, MONTH_OPTIONS} from "@/lib/climate-comparison-data";
import type {CompareRequest} from "@/lib/api";
import {
    buildComparisonSummary,
    chartScale,
    type ComparisonFilters,
    type ComparisonPeriodsState,
    type ComparisonType,
    DEFAULT_COMPARISON_PERIODS,
    defaultComparisonPeriods,
    downloadComparisonCsv,
    toAllYearOptions,
    toCompareRequest,
    toComparisonChart,
    toComparisonRows,
    toComparisonScenarioOptions,
} from "@/lib/mappers/comparison";
import {toGovernorateOptions, toVariableOptions} from "@/lib/mappers/profile";
import {cn} from "@/lib/utils";

const EMPTY_FILTERS: ComparisonFilters = {
    governorate: "",
    secondGovernorate: "",
    climateMetric: "",
    scenario: "",
    month: "all",
    comparisonType: "periods",
};

export default function ClimateComparisons() {
    const reference = useProfileReference();
    const options = useCompareOptions();

    const [filters, setFilters] = useState<ComparisonFilters>(EMPTY_FILTERS);
    const [periods, setPeriods] = useState<ComparisonPeriodsState>(DEFAULT_COMPARISON_PERIODS);
    const [formError, setFormError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState<CompareRequest | null>(null);

    const comparison = useClimateCompare(submitted);

    useEffect(() => {
        if (!reference.data || submitted) return;
        const {governorates, variables, scenarios} = reference.data;
        const defaults: ComparisonFilters = {
            governorate: governorates.find((g) => g.code === "cairo")?.code ?? governorates[0]?.code ?? "",
            secondGovernorate: governorates.find((g) => g.code === "giza")?.code
                ?? governorates.find((g) => g.code !== governorates[0]?.code)?.code
                ?? "",
            climateMetric: variables.find((v) => v.code === "tmp")?.code
                ?? variables.find((v) => v.code === "tas")?.code
                ?? variables[0]?.code
                ?? "",
            scenario: scenarios.includes("SSP2-4.5") ? "SSP2-4.5" : (scenarios[0] ?? ""),
            month: "all",
            comparisonType: "periods",
        };
        const nextPeriods = defaultComparisonPeriods(reference.data);
        queueMicrotask(() => {
            setFilters(defaults);
            setPeriods(nextPeriods);
            const request = toCompareRequest(defaults, nextPeriods, reference.data);
            if ("error" in request) {
                setFormError(request.error);
                return;
            }
            setSubmitted(request);
        });
    }, [reference.data, submitted]);

    const isGovernorates = filters.comparisonType === "governorates";
    const governorateOptions = reference.data ? toGovernorateOptions(reference.data) : [];

    const filterConfigs = useMemo<FilterConfig[]>(() => {
        const configs: FilterConfig[] = [
            {id: "governorate", label: isGovernorates ? "Governorate 1" : "Governorate", options: governorateOptions},
        ];
        if (isGovernorates) {
            configs.push({id: "secondGovernorate", label: "Governorate 2", options: governorateOptions});
        }
        configs.push(
            {
                id: "climateMetric",
                label: "Climate Variable",
                options: reference.data ? toVariableOptions(reference.data) : [],
            },
            {
                id: "scenario",
                label: "Scenario",
                options: toComparisonScenarioOptions(reference.data),
            },
        );
        return configs;
    }, [governorateOptions, isGovernorates, reference.data]);

    const yearOptions = useMemo(() => toAllYearOptions(reference.data), [reference.data]);

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prev) => ({
            ...prev,
            [id]: id === "comparisonType" ? ((value as ComparisonType) || "periods") : (value ?? ""),
        }));
    };

    const handlePeriodChange =
        (key: keyof ComparisonPeriodsState) => (part: "from" | "to", value: string | null) =>
            setPeriods((prev) => ({...prev, [key]: {...prev[key], [part]: value ?? ""}}));

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const request = toCompareRequest(filters, periods, reference.data);
        if ("error" in request) {
            setFormError(request.error);
            return;
        }
        setFormError(null);
        setSubmitted(request);
    };

    const data = comparison.data;
    const view = useMemo(() => {
        if (!data) return null;
        const chart = toComparisonChart(data);
        const values = chart.points.flatMap((p) => [p.first, p.second]);
        return {
            chart,
            scale: chartScale(values),
            rows: toComparisonRows(data),
            summary: buildComparisonSummary(data),
            warnings: [...(data.warnings ?? []), ...(data.notes ?? [])],
        };
    }, [data]);

    const missingFuture =
        submitted?.sides.some((s) => s.source === "future")
        && options.data
        && submitted.sides.some(
            (s) => s.governorate && options.data.governorates_without_future_data.includes(s.governorate),
        );

    const showSkeleton = !data && !comparison.isError && !reference.isError;

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title="Climate Comparisons"
                subtitle="Compare the same governorate between two time periods, or compare two or more governorates during the same period."
                action={
                    <ActionButton
                        variant="outline"
                        icon={Download}
                        className="w-fit"
                        disabled={!data}
                        onClick={() => data && downloadComparisonCsv(data)}
                    >
                        Export
                    </ActionButton>
                }
            />

            <FilterBar
                filters={filterConfigs}
                values={filters}
                onChange={handleFilterChange}
                onSubmit={handleSubmit}
                className={isGovernorates ? "xl:grid-cols-5" : "xl:grid-cols-4"}
            />

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <PeriodRange
                    id="first"
                    label={isGovernorates ? "Period" : "First Period"}
                    options={yearOptions}
                    className="sm:w-full"
                    {...periods.first}
                    onChange={handlePeriodChange("first")}
                />
                {!isGovernorates && (
                    <PeriodRange
                        id="second"
                        label="Second Period"
                        options={yearOptions}
                        className="sm:w-full"
                        {...periods.second}
                        onChange={handlePeriodChange("second")}
                    />
                )}
                <div className="flex w-full flex-col gap-2.5">
                    <span className="text-base leading-6 text-gray-950">Month</span>
                    <FilterSelect
                        id="month"
                        label="Month"
                        options={MONTH_OPTIONS}
                        value={filters.month}
                        onValueChange={handleFilterChange}
                    />
                </div>
                <div className="flex w-full flex-col gap-2.5">
                    <span className="text-base leading-6 text-gray-950">Comparison Type</span>
                    <FilterSelect
                        id="comparisonType"
                        label="Comparison Type"
                        options={COMPARISON_TYPES}
                        value={filters.comparisonType}
                        onValueChange={handleFilterChange}
                    />
                </div>
            </div>

            {formError && (
                <p role="alert" className="mt-3 text-sm text-red-600">{formError}</p>
            )}

            {missingFuture && (
                <p role="status" className="mt-3 text-sm text-amber-800">
                    Future observations are not available for one of the selected governorates.
                    Check climate-compare options or pick another governorate.
                </p>
            )}

            {reference.isError && (
                <ErrorNotice error={reference.error} onRetry={() => reference.refetch()}/>
            )}
            {options.isError && (
                <ErrorNotice error={options.error} onRetry={() => options.refetch()}/>
            )}
            {comparison.isError && (
                <ErrorNotice error={comparison.error} onRetry={() => comparison.refetch()}/>
            )}

            {showSkeleton && (
                <div aria-busy="true" className="mt-8 flex flex-col gap-8">
                    <div className="h-131.5 animate-pulse rounded-2xl bg-white/60"/>
                    <div className="grid gap-6 lg:grid-cols-[760fr_384fr]">
                        <div className="h-96 animate-pulse rounded-2xl bg-white/60"/>
                        <div className="h-96 animate-pulse rounded-2xl bg-white/60"/>
                    </div>
                </div>
            )}

            {data && view && (
                <div className={cn("mt-8 flex flex-col gap-8 transition-opacity", comparison.isFetching && "opacity-60")}>
                    <ProfileCard title={view.chart.title} description={view.chart.description}>
                        <TemperatureLineChart
                            data={view.chart.points}
                            xKey="month"
                            series={view.chart.series}
                            showKey
                            yDomain={view.scale.domain}
                            yTicks={view.scale.ticks}
                        />
                    </ProfileCard>
                    <div className="grid gap-6 lg:grid-cols-[760fr_384fr]">
                        <ComparisonOverviewCard rows={view.rows}/>
                        <ComparisonAnalyticsCard summary={view.summary} warnings={view.warnings}/>
                    </div>
                </div>
            )}
        </main>
    );
}
