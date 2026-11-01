"use client";

import {useEffect, useMemo, useState} from "react";
import {useMutation} from "@tanstack/react-query";
import dynamic from "next/dynamic";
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
import {ProfileRiskMap} from "@/components/climate-profile-components/ProfileRiskMap";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {downloadGovernorateProfile, type MarkazClimatePeriodParams, type ProfileParams} from "@/lib/api";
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
import {useMarkazClimatePeriod, useMarkazShapes} from "@/hooks/use-markaz-climate";
import {buildMarkazScale} from "@/lib/mappers/markaz-map";


const PERIOD_SUBTITLE = "Referenced Period - Projected Period";

const MarkazClimateLeafletMap = dynamic(
    () => import("@/components/climate-map-components/ClimateMap").then((module) => module.ClimateMap),
    {ssr: false, loading: () => <div className="h-105 w-full animate-pulse rounded-xl bg-gray-100" />},
);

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
    const [mapPeriod, setMapPeriod] = useState<"historical" | "future">("historical");
    const [formError, setFormError] = useState<string | null>(null);

    // what was last submitted (what drives the request)
    const [submitted, setSubmitted] = useState<ProfileParams | null>(null);
    const profile = useGovernorateProfile(submitted);

    const markazShapes = useMarkazShapes(submitted?.governorate ?? "");
    const referenceMapParams = useMemo<MarkazClimatePeriodParams | null>(() => submitted?.variable && submitted.baseline_start != null && submitted.baseline_end != null ? ({
        dataset: "historical",
        variable: submitted.variable,
        year_from: submitted.baseline_start,
        year_to: submitted.baseline_end,
        governorate: submitted.governorate,
    }) : null, [submitted]);
    const projectedMapParams = useMemo<MarkazClimatePeriodParams | null>(() => submitted?.variable && submitted.scenario && submitted.future_start != null && submitted.future_end != null ? ({
        dataset: "future",
        variable: submitted.variable,
        year_from: submitted.future_start,
        year_to: submitted.future_end,
        governorate: submitted.governorate,
        scenario: submitted.scenario,
    }) : null, [submitted]);
    const activeMapParams = mapPeriod === "historical" ? referenceMapParams : projectedMapParams;
    const activeMarkaz = useMarkazClimatePeriod(activeMapParams);
    const markazPoints = useMemo(() => activeMarkaz.data ?? [], [activeMarkaz.data]);
    const markazScale = useMemo(() => buildMarkazScale(markazPoints), [markazPoints]);
    const activePeriodLabel = mapPeriod === "historical" ? "Historical" : "Future projection";
    const activeYearRange = mapPeriod === "historical"
        ? `${referenceMapParams?.year_from ?? "—"}–${referenceMapParams?.year_to ?? "—"}`
        : `${projectedMapParams?.year_from ?? "—"}–${projectedMapParams?.year_to ?? "—"}`;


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
                options: reference.data ? toVariableOptions(reference.data) : [],
                contentClassName: "min-w-[min(30rem,calc(100vw-2rem))]",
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
                        <ProfileCard title={`Average ${submitted?.variable} per month`} description={PERIOD_SUBTITLE}>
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

                    <section className="grid gap-6" aria-label="Markaz climate maps">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-normal leading-8 text-foreground">District level climate map</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                    Average monthly values for each Markaz in {data.governorate.name_en}.
                            </p>
                            </div>
                            <div className="inline-flex rounded-xl border border-gray-300 bg-gray-50 p-1" role="group" aria-label="Climate map period">
                                {(["historical", "future"] as const).map((period) => (
                                    <button
                                        key={period}
                                        type="button"
                                        aria-pressed={mapPeriod === period}
                                        onClick={() => setMapPeriod(period)}
                                        className={cn(
                                            "min-h-10 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                                            mapPeriod === period
                                                ? "bg-emerald-700 text-white shadow-sm"
                                                : "text-gray-700 hover:bg-white",
                                        )}
                                    >
                                        {period === "historical" ? "Historical" : "Future"}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {markazShapes.isError && <ErrorNotice error={markazShapes.error} onRetry={() => void markazShapes.refetch()} />}
                        {activeMarkaz.isError && (
                            <ErrorNotice
                                error={activeMarkaz.error}
                                onRetry={() => void activeMarkaz.refetch()}
                            />
                        )}
                        {(markazShapes.isPending || (!!activeMapParams && activeMarkaz.isFetching)) && (
                            <p role="status" className="text-sm text-gray-600">Loading {activePeriodLabel.toLowerCase()} Markaz climate data…</p>
                        )}
                        {markazShapes.data && (
                            <ProfileCard
                                title={`${activePeriodLabel} · ${activeYearRange}`}
                                description={mapPeriod === "future" ? submitted?.scenario : `${markazPoints[0]?.unit ?? ""} · ${data.governorate.name_en}`}
                            >
                                <div className="relative isolate h-105 overflow-hidden rounded-xl bg-[#e8eee5]">
                                    <MarkazClimateLeafletMap points={[]} basemaps={["osm"]} markazShapes={markazShapes.data} markazValues={markazPoints} colorFor={markazScale.colorFor} />
                                    {!activeMarkaz.isFetching && activeMapParams && activeMarkaz.data?.length === 0 && <p className="absolute bottom-3 left-3 z-[1000] rounded-lg bg-white/90 px-3 py-2 text-xs">No climate data for this period.</p>}
                                    {!activeMapParams && <p className="absolute bottom-3 left-3 z-[1000] rounded-lg bg-white/90 px-3 py-2 text-xs">Select a future scenario to load the map.</p>}
                                </div>
                            </ProfileCard>
                        )}
                        {markazScale.legend.length > 0 && <MapLegend title={`${activePeriodLabel} scale · ${markazPoints[0]?.unit ?? ""}`} items={[
                            ...markazScale.legend,
                            {label: "No data", range: "No observations in range", swatchColor: "#9CA3AF"},
                        ]} />}
                    </section>

                    <section className="grid gap-5" aria-label="District boundaries on the risk map">
                        <div>
                            <h2 className="text-xl font-normal leading-8 text-foreground">Risk map by district</h2>
                            <p className="mt-1 text-sm text-muted-foreground">Risk values remain raster based, with Markaz boundaries for district context.</p>
                        </div>
                        <ProfileRiskMap shapes={markazShapes.data} />
                    </section>
                </div>)}
        </main>
    );
}
