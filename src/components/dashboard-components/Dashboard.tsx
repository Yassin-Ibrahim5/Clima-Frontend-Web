"use client";

import {useState, useEffect, useMemo} from "react";
import {useMutation} from "@tanstack/react-query";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Download} from "lucide-react";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {RiskLayersBySector} from "@/components/dashboard-components/RiskLayersBySector";
import {PriorityGovernorates} from "@/components/dashboard-components/PriorityGovernorates";
import {ClimateChanges} from "@/components/dashboard-components/ClimateChanges";
import {AlertsPanel} from "@/components/dashboard-components/AlertsPanel";
import OutlierExplorer from "@/components/dashboard-components/OutlierExplorer";
import { ErrorNotice } from "@/components/shared-components/QueryStatus";
import { ApiError, downloadExport } from "@/lib/api";
import { useClimateMapFilters, useFutureScenarios, useMapPoints } from "@/hooks/use-climate-map";
import { useProfileReference } from "@/hooks/use-climate-profile";
import { useRiskLayers } from "@/hooks/use-dashboard";
import { toExportParams } from "@/lib/mappers/climate-map";
import {
    buildAlerts,
    buildDashboardFilterConfigs,
    countSectors,
    defaultDashboardFilters,
    toClimateChanges,
    toDashboardQueries,
    toPriorityGovernorates,
    toSectorRisks,
    type DashboardFilters,
} from "@/lib/mappers/dashboard";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

export default function Dashboard() {
    const {locale, t} = useLocale();
    const reference = useProfileReference();
    const scenarios = useFutureScenarios();
    const riskLayers = useRiskLayers();
    const combos = useMemo(() => scenarios.data ?? [], [scenarios.data]);


    const [filters, setFilters] = useState<DashboardFilters | null>(null);
    const [submitted, setSubmitted] = useState<DashboardFilters | null>(null);
    const [referenceFallback, setReferenceFallback] = useState<{requested: string; used: string; metric: string} | null>(null);

    const initialMetric = reference.data?.variables.find((v) => v.code === "tmp")?.code
        ?? reference.data?.variables[0]?.code;
    const historicalVariable = filters?.climateMetric || initialMetric;
    const historicalAvailabilityParams = useMemo(() => ({
        data_type: "historical" as const,
        geography_type: "governorate",
        variable: historicalVariable,
    }), [historicalVariable]);
    const historicalAvailability = useClimateMapFilters(
        historicalAvailabilityParams,
        Boolean(historicalVariable),
    );
    const historicalYears = historicalAvailability.data?.options.years ?? [];

    const monthlyCombos = useMemo(
        () => combos.filter((combo) => combo.temporal_resolution === "monthly"),
        [combos],
    );
    const selectedScenarioFamily = filters
        ? monthlyCombos.find((combo) => combo.scenario === filters.scenario)?.scenario_family
        : undefined;
    const futureAvailabilityParams = useMemo(() => ({
        data_type: "future" as const,
        geography_type: "governorate",
        variable: filters?.climateMetric || undefined,
        scenario_family: selectedScenarioFamily,
        scenario: filters?.scenario || undefined,
        temporal_resolution: "monthly" as const,
    }), [filters?.climateMetric, filters?.scenario, selectedScenarioFamily]);
    const futureAvailability = useClimateMapFilters(
        futureAvailabilityParams,
        Boolean(filters?.climateMetric && filters?.scenario && selectedScenarioFamily),
    );
    const futureYears = futureAvailability.data?.options.years;
    const projectionYear = useMemo(() => {
        if (!filters || futureAvailability.isFetching || !futureYears?.length) return "";
        if (futureYears.includes(Number(filters.projectionYear))) {
            return filters.projectionYear;
        }
        const replacement = futureYears.includes(2050) ? 2050 : futureYears[0];
        return replacement === undefined ? "" : String(replacement);
    }, [filters, futureAvailability.isFetching, futureYears]);
    const referenceYear = useMemo(() => {
        if (!filters || historicalAvailability.isFetching) return filters?.referenceYear ?? "";
        if (historicalYears.includes(Number(filters.referenceYear))) return filters.referenceYear;
        return historicalYears.length ? String(Math.max(...historicalYears)) : "";
    }, [filters, historicalAvailability.isFetching, historicalYears]);
    const displayedFilters = filters ? { ...filters, projectionYear, referenceYear } : null;

    useEffect(() => {
        if (!reference.data || !scenarios.data || filters || historicalAvailability.isFetching) return;
        const defaults = defaultDashboardFilters(reference.data, scenarios.data, historicalYears);
        queueMicrotask(() => setFilters(defaults));
    }, [reference.data, scenarios.data, filters, historicalAvailability.isFetching, historicalYears]);

    useEffect(() => {
        if (!filters || historicalAvailability.isFetching || filters.referenceYear === referenceYear) return;
        queueMicrotask(() => {
            if (filters.referenceYear && referenceYear) {
                setReferenceFallback({requested: filters.referenceYear, used: referenceYear, metric: filters.climateMetric});
            }
            setFilters((prev) => prev ? {...prev, referenceYear} : prev);
        });
    }, [filters, historicalAvailability.isFetching, referenceYear]);

    useEffect(() => {
        if (!filters || submitted || futureAvailability.isFetching || !projectionYear) return;
        const initialFilters = {...filters, projectionYear};
        queueMicrotask(() => {
            setFilters(initialFilters);
            setSubmitted(initialFilters);
        });
    }, [filters, futureAvailability.isFetching, projectionYear, submitted]);

    const queries = useMemo(
        () => {
            if (!submitted) return null;
            return toDashboardQueries(submitted, combos);
        },
        [submitted, combos]
    );
    const baseline = useMapPoints(queries?.baseline ?? null);
    const future = useMapPoints(queries?.future ?? null);

    const latestHistoricalYear = historicalYears.length ? String(Math.max(...historicalYears)) : "";
    useEffect(() => {
        if (
            !submitted || !baseline.isError || historicalAvailability.isFetching ||
            filters?.climateMetric !== submitted.climateMetric || !latestHistoricalYear ||
            submitted.referenceYear === latestHistoricalYear || !(baseline.error instanceof ApiError)
        ) return;

        const errorBody = baseline.error.body as {error?: {code?: string; field?: string}} | undefined;
        const unavailableField = errorBody?.error?.code === "invalid_selection" &&
            (errorBody.error.field === "year" || errorBody.error.field === "month");
        if (!unavailableField) return;

        const requested = submitted.referenceYear;
        queueMicrotask(() => {
            setReferenceFallback({requested, used: latestHistoricalYear, metric: submitted.climateMetric});
            setFilters((prev) => prev ? {...prev, referenceYear: latestHistoricalYear} : prev);
            setSubmitted((prev) => prev?.referenceYear === requested
                ? {...prev, referenceYear: latestHistoricalYear}
                : prev);
        });
    }, [submitted, baseline.isError, baseline.error, historicalAvailability.isFetching, filters?.climateMetric, latestHistoricalYear]);


    const layers = useMemo(() => riskLayers.data?.layers ?? [], [riskLayers.data]);
    const sectors = useMemo(() => toSectorRisks(layers, 6, locale), [layers, locale]);
    const priority = useMemo(() => toPriorityGovernorates(queries ? future.data : undefined, 6, locale), [queries, future.data, locale]);
    const changes = useMemo(
        () => (queries ? toClimateChanges(baseline.data, future.data, 4, locale) : []),
        [queries, baseline.data, future.data, locale]
    );

    const selectedMetric = reference.data?.variables.find((v) => v.code === submitted?.climateMetric);
    const selectedMetricName = locale === "ar"
        ? selectedMetric?.name_ar ?? submitted?.climateMetric ?? ""
        : locale === "fr"
            ? selectedMetric?.name_fr || selectedMetric?.name_en || submitted?.climateMetric || ""
            : selectedMetric?.name_en || submitted?.climateMetric || "";
    const alerts = useMemo(
        () =>
            submitted ? buildAlerts(future.data, {
                year: Number(submitted.projectionYear),
                month: Number(submitted.month),
                scenario: submitted.scenario,
                metric: selectedMetricName,
            }, locale)
                : [],
        [submitted, future.data, selectedMetricName, locale]
    );

    const filterConfigs = useMemo(
        () => buildDashboardFilterConfigs(
            reference.data,
            combos,
            futureYears ?? [],
            futureAvailability.isFetching || !futureAvailability.data,
            historicalYears,
            historicalAvailability.isFetching,
            locale,
        ),
        [reference.data, combos, futureYears, futureAvailability.isFetching, futureAvailability.data, historicalYears, historicalAvailability.isFetching, locale]
    );

    const handleFilterChange =(id: string, value: string | null) => {
        if (id === "climateMetric" || id === "referenceYear") setReferenceFallback(null);
        setFilters((prev) => (prev ? {...prev, [id]: value} : prev));
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (displayedFilters) {
            setFilters(displayedFilters);
            setSubmitted(displayedFilters);
        }
    };

    const exportParams = queries ? toExportParams(queries.future) : null;
    const exportData = useMutation({
        mutationFn: () => downloadExport("csv", exportParams ?? undefined)
    });
    const isFetching = baseline.isFetching || future.isFetching;
    const loadError = reference.error ?? scenarios.error ?? riskLayers.error ?? futureAvailability.error ?? historicalAvailability.error ?? future.error;

    const retry = () => {
        [reference, scenarios, riskLayers, futureAvailability, historicalAvailability, baseline, future].forEach((q) => q.isError && q.refetch());
    }

    const subtitle = t("{governorates} governorates | {layers} risk layers | {sectors} sectors", {
        governorates: reference.data?.governorates.length ?? "—",
        layers: riskLayers.data?.count ?? "—",
        sectors: riskLayers.data ? countSectors(layers) : "—",
    });

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <PageHeader
                title="ECIP Dashboard"
                subtitle={subtitle}
                action={
                    <ActionButton
                        variant="outline"
                        icon={Download}
                        className="w-fit"
                        disabled={!exportParams || exportData.isPending}
                        onClick={() => exportData.mutate()}
                    >
                        Export
                    </ActionButton>
                }
            />

            <FilterBar
                className="mt-7 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]"
                filters={filterConfigs}
                values={displayedFilters ?? ({} as Record<string, string>)}
                onChange={handleFilterChange}
                onSubmit={handleSubmit}
                submitDisabled={!displayedFilters || futureAvailability.isFetching || !futureYears?.length || !projectionYear}
            />

            {loadError && <ErrorNotice error={loadError} onRetry={retry} />}
            {exportData.isError && <ErrorNotice error={exportData.error} />}

            <div className={cn("mt-10 flex flex-col gap-9 transition-opacity", isFetching && "opacity-60")}>
                <div className="grid gap-8 lg:grid-cols-[628fr_508fr]">
                    <RiskLayersBySector sectors={sectors}/>
                    <PriorityGovernorates
                        items={priority}
                        description={(() => {
                            return selectedMetric
                                ? `Highest projected ${selectedMetricName} by governorate — ${submitted?.scenario}, ${submitted?.month}/${submitted?.projectionYear}`
                                : "Governorates ranked by the selected projected climate metric";
                        })()}
                        unitLabel={selectedMetric?.unit ?? ""}
                    />
                </div>
                <div className="grid gap-7 lg:grid-cols-[768fr_384fr]">
                    <ClimateChanges
                        changes={changes}
                        baselineUnavailable={Boolean(submitted && !submitted.referenceYear) || baseline.isError || (baseline.isSuccess && baseline.data.length === 0)}
                        isLoading={baseline.isLoading || future.isLoading}
                        description={
                            submitted && referenceFallback?.used === submitted.referenceYear && referenceFallback.metric === submitted.climateMetric && baseline.isSuccess && baseline.data.length > 0
                                ? t("Reference year {requested} unavailable; using latest available year {used} → Projected {projectionYear}", {
                                    requested: referenceFallback.requested,
                                    used: referenceFallback.used,
                                    projectionYear: submitted.projectionYear,
                                })
                                : submitted ? `Reference ${submitted.referenceYear} → Projected ${submitted.projectionYear}`
                            : ""
                        }
                    />
                    <AlertsPanel alerts={alerts}/>
                </div>
            </div>
            <OutlierExplorer/>
        </main>
    );
}
