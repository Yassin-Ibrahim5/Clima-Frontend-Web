"use client";

import {useMemo, useState} from "react";
import type {SubmitEvent} from "react";
import {AlertsPanel} from "@/components/dashboard-components/AlertsPanel";
import {MonthlyDataGrid} from "@/components/dashboard-components/MonthlyDataGrid";
import {OutlierTable} from "@/components/dashboard-components/OutlierTable";
import {PeriodRange} from "@/components/climate-profile-components/PeriodRange";
import {PanelCard} from "@/components/shared-components/ChartCard";
import {FilterBar, type FilterConfig} from "@/components/shared-components/FilterBar";
import {CardsSkeleton, ErrorNotice} from "@/components/shared-components/QueryStatus";
import {useFutureScenarios} from "@/hooks/use-climate-map";
import {useProfileReference} from "@/hooks/use-climate-profile";
import {useFutureSeries} from "@/hooks/use-outliers";
import {useYearRanges} from "@/hooks/use-year-ranges";
import {buildMonthlyOutliers} from "@/lib/mappers/outlier-alerts";
import {toGovernorateOptions, toVariableOptions, toYearOptions} from "@/lib/mappers/profile";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

type Choice = {
    governorate: string;
    variable: string;
    scenario: string;
    model: string;
};

/** What was sent when the user pressed the submit button. */
type Submitted = Choice & {
    family: string;
    from: number;
    to: number;
};

const firstValue = (options: {value: string}[], preferred?: string) =>
    options.find((o) => o.value === preferred)?.value ?? options[0]?.value ?? "";

const uniqueOptions = (values: string[]) => [...new Set(values)].map((v) => ({value: v, label: v}));

export default function OutlierExplorer() {
    const {locale} = useLocale();
    const reference = useProfileReference();
    const scenarios = useFutureScenarios();
    const years = useYearRanges();

    // Only what the user changed is stored. Everything else falls back to a default
    // worked out from the loaded options, so there is no effect to sync them.
    const [picked, setPicked] = useState<Partial<Choice>>({});
    const [pickedPeriod, setPickedPeriod] = useState<{from?: string; to?: string}>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState<Submitted | null>(null);

    // Only monthly projections are used.
    const monthly = useMemo(
        () => (scenarios.data ?? []).filter((s) => s.temporal_resolution === "monthly"),
        [scenarios.data]
    );

    const governorateOptions = useMemo(
        () => (reference.data ? toGovernorateOptions(reference.data, locale) : []),
        [reference.data, locale]
    );
    const variableOptions = useMemo(
        () => (reference.data ? toVariableOptions(reference.data, locale) : []),
        [reference.data, locale]
    );
    const scenarioOptions = useMemo(() => uniqueOptions(monthly.map((s) => s.scenario)), [monthly]);

    const scenario = picked.scenario ?? firstValue(scenarioOptions, "SSP2-4.5");
    const modelOptions = useMemo(
        () => uniqueOptions(monthly.filter((s) => s.scenario === scenario).map((s) => s.model_name)),
        [monthly, scenario]
    );

    const current: Choice = {
        governorate: picked.governorate ?? firstValue(governorateOptions),
        variable: picked.variable ?? firstValue(variableOptions, "pre"),
        scenario,
        model: modelOptions.find((o) => o.value === picked.model)?.value ?? firstValue(modelOptions),
    };

    const filters: FilterConfig[] = [
        {id: "governorate", label: "Governorate", options: governorateOptions},
        {id: "variable", label: "Climate Metric", options: variableOptions},
        {id: "scenario", label: "Scenario", options: scenarioOptions},
        {id: "model", label: "Climate Model", options: modelOptions},
    ];

    const yearOptions = useMemo(
        () => (years.ranges ? toYearOptions(years.ranges.future) : []),
        [years.ranges]
    );
    const from = pickedPeriod.from ?? yearOptions[0]?.value ?? "";
    const to = pickedPeriod.to ?? yearOptions[yearOptions.length - 1]?.value ?? "";

    const handleFilterChange = (id: string, value: string | null) =>
        setPicked((prev) => ({
            ...prev,
            [id]: value ?? undefined,
            // A different scenario can have different models, so drop the old choice.
            ...(id === "scenario" ? {model: undefined} : {}),
        }));

    const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        const row = monthly.find((s) => s.scenario === current.scenario && s.model_name === current.model);
        if (!current.governorate || !current.variable || !row) return;
        if (Number(from) > Number(to)) {
            setFormError("The start year can't be after the end year.");
            return;
        }
        setFormError(null);
        setSubmitted({...current, family: row.scenario_family, from: Number(from), to: Number(to)});
    };

    // No `year` is sent: the whole series is fetched once, and the chosen period
    // only decides which results are shown.
    const series = useFutureSeries(
        submitted && {
            geography_type: "governorate",
            geography_code: submitted.governorate,
            variable: submitted.variable,
            scenario_family: submitted.family,
            scenario: submitted.scenario,
            model_name: submitted.model,
            temporal_resolution: "monthly",
        }
    );

    const result = useMemo(
        () =>
            series.data && submitted
                ? buildMonthlyOutliers(series.data, submitted.from, submitted.to, submitted.variable)
                : null,
        [series.data, submitted]
    );

    const setupError = reference.error ?? scenarios.error;
    const hasOutliers = (result?.outliers.length ?? 0) > 0;
    const hasRows = !!series.data && series.data.length > 0;

    // One short line under the form: what was found, or why nothing is shown.
    let status: string | null = null;
    if (submitted && series.isSuccess && !hasRows) {
        status =
            "There is no monthly projection data for this governorate, climate metric, scenario and model. Try another combination.";
    } else if (result && submitted && hasRows) {
        const n = result.outliers.length;
        status =
            `${n} ${n === 1 ? "outlier" : "outliers"} found in ${result.series.length} months. ` +
            `Compared with ${result.yearsUsed} projected years (${submitted.scenario}, ${submitted.model}).` +
            (n > result.alerts.length ? ` Alerts show the ${result.alerts.length} largest.` : "");
    }

    return (
        <section className="mt-9 flex flex-col gap-9">
            <PanelCard
                title="Projected Outliers"
                description="Months that stand out from the usual pattern in a governorate's climate projections. Values are model projections, not forecasts of specific events."
                contentClassName="pt-3"
            >
                <FilterBar
                    className="mt-0"
                    filters={filters}
                    values={current}
                    onChange={handleFilterChange}
                    onSubmit={handleSubmit}
                />

                <PeriodRange
                    className="mt-5"
                    id="outlier-period"
                    label="Projected Period"
                    options={yearOptions}
                    from={from}
                    to={to}
                    onChange={(part, value) =>
                        setPickedPeriod((prev) => ({...prev, [part]: value ?? undefined}))
                    }
                />

                {formError && <p className="mt-3 text-sm text-red-600">{formError}</p>}
                {status && <p className="mt-4 text-sm leading-5 text-gray-700">{status}</p>}
            </PanelCard>

            {setupError && (
                <ErrorNotice
                    error={setupError}
                    onRetry={() => {
                        void reference.refetch();
                        void scenarios.refetch();
                    }}
                />
            )}

            {submitted && series.isError && (
                <ErrorNotice error={series.error} onRetry={() => void series.refetch()}/>
            )}

            {submitted && series.isPending && !series.isError && <CardsSkeleton/>}

            {result && submitted && hasRows && (
                <div className={cn("flex flex-col gap-9 transition-opacity", series.isFetching && "opacity-60")}>
                    <div className={cn("grid gap-7", hasOutliers && "lg:grid-cols-[768fr_384fr]")}>
                        {hasOutliers && <OutlierTable outliers={result.outliers} unit={result.unit}/>}
                        <AlertsPanel alerts={result.alerts}/>
                    </div>
                    <MonthlyDataGrid series={result.series} outliers={result.outliers} unit={result.unit}/>
                </div>
            )}
        </section>
    );
}
