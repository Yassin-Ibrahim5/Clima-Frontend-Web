"use client";

import {useEffect, useMemo, useState} from "react";
import {useMutation} from "@tanstack/react-query";
import {Download} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import type {FilterConfig} from "@/components/shared-components/FilterBar";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {CardsSkeleton, ErrorNotice} from "@/components/shared-components/QueryStatus";
import {AnalyticsCard} from "@/components/climate-profile-components/AnalyticsCard";
import {ExtremesCard} from "@/components/climate-profile-components/ExtremesCard";
import {PeriodRange} from "@/components/climate-profile-components/PeriodRange";
import {TechnicalOverviewCard} from "@/components/climate-profile-components/TechnicalOverviewCard";
import {TemperatureLineChart} from "@/components/climate-profile-components/TemperatureLineChart";
import {downloadGovernorateProfile, type ProfileParams} from "@/lib/api";
import {ANNUAL_SERIES, MONTHLY_SERIES} from "@/lib/climate-profile-data";
import {useGovernorateProfile, useProfileReference} from "@/hooks/use-climate-profile";
import {
    buildAnalyticsSummary,
    DEFAULT_PERIODS,
    type PeriodsState,
    type ProfileFilters,
    toAnnualSeries,
    toExtremes,
    toGovernorateOptions,
    toMonthlySeries,
    toProfileParams,
    toScenarioOptions,
    toSeasons,
    toTechnicalRows,
    toVariableOptions,
    toYearOptions,
} from "@/lib/mappers/profile";
import {cn} from "@/lib/utils";
import {useYearRanges} from "@/hooks/use-year-ranges";


const PERIOD_SUBTITLE = "Referenced Period - Projected Period";
const EMPTY_PERIOD = {from: "", to: ""};
const UNAVAILABLE_YEARS_MESSAGE =
    "The backend didn't return the available year ranges (year_ranges), so the period selectors can't be filled.";

export default function ClimateProfile() {
    const reference = useProfileReference();
    const years = useYearRanges();

    // What's currently selected in the form
    const [filters, setFilters] = useState<ProfileFilters>({
        governorate: "",
        climateMetric: "",
        scenario: "",
    });
    const [periods, setPeriods] = useState<PeriodsState>(DEFAULT_PERIODS);
    const [formError, setFormError] = useState<string | null>(null);

    // what was last submitted (what drives the request)
    const [submitted, setSubmitted] = useState<ProfileParams | null>(null);
    const profile = useGovernorateProfile(submitted);


    useEffect(() => {
        if (!reference.data || submitted) return;
        const {governorates, variables, scenarios} = reference.data;
        const defaults: ProfileFilters = {
            governorate: governorates[0]?.code ?? "",
            climateMetric: variables.find((v) => v.code === "tas")?.code ?? variables[0]?.code ?? "",
            scenario: scenarios.includes("SSP2-4.5") ? "SSP2-4.5" : (scenarios[0] ?? ""),
        };
        queueMicrotask(() => {
            setFilters(defaults);
            setSubmitted(toProfileParams(defaults, periods));
        });
    }, [reference.data, submitted, periods]);

    const filterConfigs = useMemo<FilterConfig[]>(
        () => [
            {
                id: "governorate",
                label: "Governorate",
                options: reference.data ? toGovernorateOptions(reference.data) : []
            },
            {
                id: "climateMetric",
                label: "Climate Metric",
                options: reference.data ? toVariableOptions(reference.data) : []
            },
            {id: "scenario", label: "Scenario", options: reference.data ? toScenarioOptions(reference.data) : []},
        ],
        [reference.data]
    );

    const historicalYears = useMemo(
        () => (years.ranges ? toYearOptions(years.ranges.historical) : []),
        [years.ranges]
    );

    const futureYears = useMemo(
        () => (years.ranges ? toYearOptions(years.ranges.future) : []),
        [years.ranges]
    );

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prev) => ({...prev, [id]: value}));
    }

    const handlePeriodChange =
        (key: keyof PeriodsState) => (part: "from" | "to", value: string | null) =>
            setPeriods((prev) => ({...prev, [key]: {...prev[key], [part]: value}}));

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const params = toProfileParams(filters, periods);
        if (!params.governorate) return;
        if (
            (params.baseline_start ?? 0) > (params.baseline_end ?? 0) ||
            (params.future_start ?? 0) > (params.future_end ?? 0)
        ) {
            setFormError("A period's start year cannot be greater than its end year.");
            return;
        }

        setFormError(null);
        setSubmitted(params);
    };

    const exportProfile = useMutation({
        mutationFn: (params: ProfileParams) => downloadGovernorateProfile(params, "excel")
    });

    const data = profile.data;
    const hasData = data != null && (data.records.historical_months > 0 || data.records.future_months > 0);
    const view = useMemo(
        () =>
            hasData && data && {
                monthly: toMonthlySeries(data),
                annual: toAnnualSeries(data),
                seasons: toSeasons(data),
                extremes: toExtremes(data),
                rows: toTechnicalRows(data),
                summary: buildAnalyticsSummary(data),
            },
        [data, hasData]
    );

    const showSkeleton = !data && !profile.isError && !reference.isError;


    console.log(data)
    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title={"Climate Profile"}
                subtitle="An overview of regional climate patterns, historical trends, and project changes across governorates."
                action={
                    <ActionButton
                        variant="outline"
                        icon={Download}
                        className="w-fit"
                        disabled={!submitted || exportProfile.isPending}
                        onClick={() => submitted && exportProfile.mutate(submitted)}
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
            />
            <div className="mt-6 flex flex-wrap gap-6">
                <PeriodRange
                    id={"reference"}
                    label={"Reference Period"}
                    options={historicalYears}
                    {...periods.reference}
                    onChange={handlePeriodChange("reference")}
                />
                <PeriodRange
                    id="projected"
                    label="Projected Period"
                    options={futureYears}
                    {...periods.projected}
                    onChange={handlePeriodChange("projected")}
                />
            </div>

            {formError && (
                <p role="alert" className="mt-3 text-sm text-red-600">{formError}</p>
            )}

            {exportProfile.isError && <ErrorNotice error={exportProfile.error}/>}
            {reference.isError && (
                <ErrorNotice error={reference.error} onRetry={() => reference.refetch()}/>
            )}

            {profile.isError && (
                <ErrorNotice error={profile.error} onRetry={() => profile.refetch()}/>
            )}

            {showSkeleton && <CardsSkeleton/>}

            {data && view && (
                <div
                    className={cn("mt-8 flex flex-col gap-8 transition-opacity", profile.isFetching && "opacity-60")}>
                    <div className="grid gap-6 lg:grid-cols-[628fr_519fr]">
                        <ProfileCard title="Average temperature per month" description={PERIOD_SUBTITLE}>
                            <TemperatureLineChart
                                data={view.monthly}
                                xKey="month"
                                series={MONTHLY_SERIES}/>
                        </ProfileCard>
                        <AnalyticsCard summary={view.summary} seasons={view.seasons}/>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-[760fr_384fr]">
                        <TechnicalOverviewCard rows={view.rows}/>
                        <ExtremesCard extremes={view.extremes}/>
                    </div>

                    <ProfileCard title={"Historical Annual Analysis"} description={PERIOD_SUBTITLE}>
                        <TemperatureLineChart
                            data={view.annual}
                            xKey="year"
                            series={ANNUAL_SERIES}/>
                    </ProfileCard>
                </div>)}
        </main>
    );
}