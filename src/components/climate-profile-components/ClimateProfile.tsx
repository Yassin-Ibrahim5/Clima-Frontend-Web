"use client";

import {useEffect, useMemo, useState, type FormEvent} from "react";
import {useMutation} from "@tanstack/react-query";
import {Download} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import type {FilterConfig} from "@/components/shared-components/FilterBar";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {CardsSkeleton, ErrorNotice} from "@/components/shared-components/QueryStatus";
import {ClimateMetricsTable} from "@/components/climate-profile-components/ClimateMetricsTable";
import {ProfileRiskMap} from "@/components/climate-profile-components/ProfileRiskMap";
import {StatTile} from "@/components/climate-profile-components/StatTile";
import {TemperatureLineChart} from "@/components/climate-profile-components/TemperatureLineChart";
import {downloadGovernorateProfile, type ProfileParams, type ProfileComparisonRow} from "@/lib/api";
import {useGovernorateProfile, useProfileReference} from "@/hooks/use-climate-profile";
import {useLocale} from "@/components/shared-components/locale-provider";
import {formatProfileValue, toGovernorateOptions, toYearOptions, yearRangesOf} from "@/lib/mappers/profile";

const DEFAULT_SCENARIO = "SSP2-4.5";
const DEFAULT_VARIABLE = "tmp";
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type MetricWithYearValue = ProfileComparisonRow & {
    year_value: number | null;
    year_source: "Observed" | "Projected" | null;
};
type ProfileSection = "climate" | "risk";

function localizedName(item: {name_en: string; name_ar?: string; name_fr?: string}, locale: string) {
    if (locale === "ar") return item.name_ar || item.name_en;
    if (locale === "fr") return item.name_fr || item.name_en;
    return item.name_en;
}

function createProfileParams(governorate: string, year: number, scenario: string, variable: string): ProfileParams {
    return {
        governorate,
        variable,
        scenario,
        baseline_start: year,
        baseline_end: year,
        future_start: year,
        future_end: year,
    };
}

function chartAxis(values: number[]): {domain: [number, number]; ticks: number[]} {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min;
    const padding = span === 0 ? Math.max(Math.abs(min) * 0.05, 1) : span * 0.12;
    const low = min - padding;
    const high = max + padding;
    const ticks = Array.from({length: 5}, (_, index) => Number((low + ((high - low) * index) / 4).toPrecision(4)));
    return {domain: [low, high], ticks};
}

function preferredYearValue(row: ProfileComparisonRow) {
    if (row.baseline_value != null) return {value: row.baseline_value, source: "Observed" as const};
    if (row.future_value != null) return {value: row.future_value, source: "Projected" as const};
    return {value: null, source: null};
}

export default function ClimateProfile() {
    const {t, locale} = useLocale();
    const currentYear = new Date().getFullYear();
    const reference = useProfileReference();
    const [governorate, setGovernorate] = useState("");
    const [selectedYear, setSelectedYear] = useState(String(currentYear));
    const [activeSection, setActiveSection] = useState<ProfileSection>("risk");
    const [formError, setFormError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState<ProfileParams | null>(null);
    const profile = useGovernorateProfile(submitted);
    const data = profile.data;

    const yearRange = useMemo(() => reference.data ? yearRangesOf(reference.data) : null, [reference.data]);
    const availableYears = useMemo(() => {
        if (!yearRange) return [];
        return toYearOptions({
            min: Math.min(yearRange.historical.min, yearRange.future.min),
            max: Math.max(yearRange.historical.max, yearRange.future.max),
        });
    }, [yearRange]);

    useEffect(() => {
        if (!reference.data || submitted) return;
        const defaultGovernorate = reference.data.governorates.find(({code}) => code !== "all_egypt")
            ?? reference.data.governorates[0];
        const minYear = availableYears.length ? Number(availableYears[0].value) : currentYear;
        const maxYear = availableYears.length ? Number(availableYears[availableYears.length - 1].value) : currentYear;
        const defaultYear = Math.max(minYear, Math.min(currentYear, maxYear));
        const scenario = reference.data.scenarios.includes(DEFAULT_SCENARIO)
            ? DEFAULT_SCENARIO
            : reference.data.scenarios[0] ?? DEFAULT_SCENARIO;
        const variable = reference.data.variables.find(({code}) => code === DEFAULT_VARIABLE)?.code
            ?? reference.data.variables[0]?.code
            ?? DEFAULT_VARIABLE;
        if (!defaultGovernorate) return;

        setGovernorate(defaultGovernorate.code);
        setSelectedYear(String(defaultYear));
        setSubmitted(createProfileParams(defaultGovernorate.code, defaultYear, scenario, variable));
    }, [availableYears, currentYear, reference.data, submitted]);

    const filters = useMemo<FilterConfig[]>(() => [
        {
            id: "governorate",
            label: "Governorate",
            options: reference.data
                ? toGovernorateOptions(reference.data, locale).filter(({value}) => value !== "all_egypt")
                : [],
        },
        {id: "analysisYear", label: "Analysis year", options: availableYears},
    ], [availableYears, locale, reference.data]);

    const filterValues = {governorate, analysisYear: selectedYear};

    const handleFilterChange = (id: string, value: string | null) => {
        if (id === "governorate") setGovernorate(value ?? "");
        if (id === "analysisYear") setSelectedYear(value ?? "");
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const year = Number(selectedYear);
        if (!governorate || !Number.isInteger(year) || !availableYears.some(({value}) => Number(value) === year)) {
            setFormError(t("Choose a valid analysis year."));
            return;
        }

        const scenarios = reference.data?.scenarios ?? [];
        const scenario = scenarios.includes(DEFAULT_SCENARIO) ? DEFAULT_SCENARIO : scenarios[0] ?? DEFAULT_SCENARIO;
        const variable = reference.data?.variables.find(({code}) => code === DEFAULT_VARIABLE)?.code
            ?? reference.data?.variables[0]?.code
            ?? DEFAULT_VARIABLE;
        setFormError(null);
        setSubmitted(createProfileParams(governorate, year, scenario, variable));
    };

    const exportProfile = useMutation({
        mutationFn: (params: ProfileParams) => downloadGovernorateProfile(params, "excel"),
    });

    const year = submitted?.future_start ?? Number(selectedYear);
    const metricRows = useMemo<MetricWithYearValue[]>(() => (data?.comparison ?? []).map((row) => {
        const selected = preferredYearValue(row);
        return {...row, year_value: selected.value, year_source: selected.source};
    }), [data]);
    const namedMetricRows = useMemo(() => metricRows.map((row) => ({...row, label: localizedName(row, locale)})), [locale, metricRows]);

    const keyFor = (row: MetricWithYearValue) => row.code.toLowerCase();
    const findMetric = (codes: string[], matchesName: (name: string) => boolean) =>
        namedMetricRows.find((row) => codes.includes(keyFor(row)) && row.year_value != null)
        ?? namedMetricRows.find((row) => matchesName(`${row.name_en} ${row.code}`) && row.year_value != null);
    const highlights = [
        {title: "Average temperature", row: findMetric(["tmp", "tas", "temp", "tmean"], (name) => /mean|average|متوسط/i.test(name) && /temp|حرار/i.test(name))},
        {title: "Maximum temperature", row: findMetric(["tmx", "tmax", "tasmax"], (name) => /max|عظمى/i.test(name) && /temp|حرار/i.test(name))},
        {title: "Annual precipitation", row: findMetric(["pr", "pre", "precip"], (name) => /precip|rain|أمطار/i.test(name))},
    ].filter((item): item is {title: string; row: typeof namedMetricRows[number]} => Boolean(item.row));

    const monthFormatter = useMemo(() => new Intl.DateTimeFormat(locale, {month: "short"}), [locale]);
    const selectedVariableSource = data?.selected_summary.baseline_value != null
        ? "Observed"
        : data?.selected_summary.future_value != null
            ? "Projected"
            : null;
    const monthlyData = useMemo(() => (data?.monthly ?? []).map((month) => ({
        month: monthFormatter.format(new Date(2020, month.month - 1, 1)),
        value: selectedVariableSource === "Observed"
            ? month.baseline
            : selectedVariableSource === "Projected"
                ? month.future
                : month.baseline ?? month.future,
    })), [data, monthFormatter, selectedVariableSource]);
    const monthlyValues = monthlyData.flatMap(({value}) => value == null ? [] : [value]).filter(Number.isFinite);
    const monthlyAxis = monthlyValues.length ? chartAxis(monthlyValues) : null;
    const variableName = data ? localizedName(data.variable, locale) : "";
    const chartSeries = [{key: "value", label: `${variableName} (${data?.variable.unit ?? ""})`, color: "#047857"}];
    const seasonValues = (data?.seasonal ?? []).map((season) => ({
        season: season.season,
        value: selectedVariableSource === "Observed"
            ? season.baseline
            : selectedVariableSource === "Projected"
                ? season.future
                : season.baseline ?? season.future,
        source: selectedVariableSource
            ?? (season.baseline != null ? "Observed" : season.future != null ? "Projected" : null),
    }));
    const annualExtremes = data
        ? selectedVariableSource === "Observed"
            ? data.extremes.historical
            : selectedVariableSource === "Projected"
                ? data.extremes.future
                : data.extremes.historical.minimum || data.extremes.historical.maximum
                    ? data.extremes.historical
                    : data.extremes.future
        : null;
    const selectedGovernorate = data ? localizedName(data.governorate, locale) : governorate;
    const scenarioLabel = data?.scenario ?? submitted?.scenario ?? DEFAULT_SCENARIO;
    const showSkeleton = !data && !profile.isError && !reference.isError;

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title="Climate Profile"
                subtitle="View climate information and risk information in separate sections."
                action={
                    activeSection === "climate" ? (
                        <ActionButton
                            variant="outline"
                            icon={Download}
                            className="w-fit"
                            disabled={!submitted || exportProfile.isPending}
                            onClick={() => submitted && exportProfile.mutate(submitted)}
                        >
                            Export
                        </ActionButton>
                    ) : undefined
                }
            />

            <div className="mt-6 inline-flex rounded-xl border border-gray-300 bg-gray-50 p-1" role="group" aria-label={t("Profile data type")}>
                {([ ["risk", "Risk data"], ["climate", "Climate data"] ] as const).map(([section, label]) => (
                    <button
                        key={section}
                        type="button"
                        aria-pressed={activeSection === section}
                        onClick={() => setActiveSection(section)}
                        className={`min-h-10 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${activeSection === section ? "bg-emerald-700 text-white shadow-sm" : "text-gray-700 hover:bg-white"}`}
                    >
                        {t(label)}
                    </button>
                ))}
            </div>

            {activeSection === "climate" && (
                <>
                    <FilterBar
                        filters={filters}
                        values={filterValues}
                        onChange={handleFilterChange}
                        onSubmit={handleSubmit}
                        submitDisabled={!availableYears.length || !governorate || !selectedYear}
                        className="md:grid-cols-3"
                    />
                    {formError && <p role="alert" className="mt-3 text-sm text-red-600">{formError}</p>}
                    {exportProfile.isError && <ErrorNotice error={exportProfile.error}/>}
                    {reference.isError && <ErrorNotice error={reference.error} onRetry={() => reference.refetch()}/>}
                    {profile.isError && <ErrorNotice error={profile.error} onRetry={() => profile.refetch()}/>}
                    {showSkeleton && <CardsSkeleton/>}
                </>
            )}

            {activeSection === "climate" && data && (
                <div className={`mt-8 flex flex-col gap-8 transition-opacity ${profile.isFetching ? "opacity-60" : ""}`}>
                    <section className="grid gap-5" aria-label={t("Climate overview")}>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-xl font-normal leading-8 text-foreground">
                                    {t("Governorate year profile", {governorate: selectedGovernorate, year})}
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    {t("Observed values are used when available; projections use {scenario}.", {scenario: scenarioLabel})}
                                </p>
                            </div>
                        </div>

                        {highlights.length > 0 && (
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                {highlights.map(({title, row}) => (
                                    <StatTile key={row.code} className="flex-col justify-center gap-1 border-gray-300 bg-background">
                                        <span className="text-xs text-muted-foreground">{t(title)}</span>
                                        <strong className="text-xl text-foreground">{formatProfileValue(row.year_value, row.unit)}</strong>
                                        <span className="text-xs text-muted-foreground">{t(row.year_source ?? "No data")}</span>
                                    </StatTile>
                                ))}
                            </div>
                        )}

                        <ClimateMetricsTable rows={data.comparison} year={year}/>

                        <div className="grid gap-5 lg:grid-cols-2">
                            <ProfileCard title="Monthly pattern for {variable}" titleParams={{variable: variableName}} description="Monthly values for the selected year. Observed values are preferred when available.">
                                {monthlyValues.length ? (
                                    <TemperatureLineChart
                                        data={monthlyData}
                                        xKey="month"
                                        series={chartSeries}
                                        yDomain={monthlyAxis?.domain}
                                        yTicks={monthlyAxis?.ticks}
                                    />
                                ) : (
                                    <p className="text-sm text-muted-foreground">{t("No monthly values are available for this year.")}</p>
                                )}
                            </ProfileCard>

                            <ProfileCard title="Seasonal values for {variable}" titleParams={{variable: variableName}} description="Seasonal averages for the selected year.">
                                <div className="overflow-x-auto rounded-lg border border-gray-300">
                                    <table className="w-full border-collapse text-sm">
                                        <thead className="bg-gray-50 text-start">
                                            <tr>
                                                <th className="px-4 py-3 font-medium">{t("Season")}</th>
                                                <th className="px-4 py-3 font-medium">{t("Value")}</th>
                                                <th className="px-4 py-3 font-medium">{t("Data source")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {seasonValues.map((season) => (
                                                <tr key={season.season} className="border-t">
                                                    <td className="px-4 py-3 font-medium">{t(season.season)}</td>
                                                    <td className="px-4 py-3 tabular-nums">{formatProfileValue(season.value, data.variable.unit)}</td>
                                                    <td className="px-4 py-3 text-muted-foreground">{t(season.source ?? "No data")}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                {annualExtremes && (
                                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                        {[{label: "Lowest monthly value", point: annualExtremes.minimum}, {label: "Highest monthly value", point: annualExtremes.maximum}].map(({label, point}) => (
                                            <StatTile key={label} className="flex-col items-start gap-1 border-gray-300 bg-background">
                                                <span className="text-xs text-muted-foreground">{t(label)}</span>
                                                <strong className="text-lg text-foreground">{formatProfileValue(point?.value ?? null, data.variable.unit)}</strong>
                                                {point && <span className="text-xs text-muted-foreground">{t(MONTH_NAMES[point.month - 1] ?? "Month")} {point.year}</span>}
                                            </StatTile>
                                        ))}
                                    </div>
                                )}
                            </ProfileCard>
                        </div>
                    </section>

                </div>
            )}

            <div className="mt-8" hidden={activeSection !== "risk"}>
                <ProfileRiskMap
                    initialGovernorate={governorate || submitted?.governorate || ""}
                    active={activeSection === "risk"}
                />
            </div>
        </main>
    );
}
