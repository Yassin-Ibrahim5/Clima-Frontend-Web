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
import { downloadExport } from "@/lib/api";
import { useClimateMapFilters, useFutureScenarios, useMapPoints } from "@/hooks/use-climate-map";
import { useProfileReference } from "@/hooks/use-climate-profile";
import { useRiskLayers } from "@/hooks/use-dashboard";
import { toExportParams } from "@/lib/mappers/climate-map";
import {
    HEAT_VARIABLE,
    HEAT_THRESHOLD,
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
    const heatAvailabilityParams = useMemo(() => ({
        data_type: "heat" as const,
        geography_type: "governorate",
        variable: HEAT_VARIABLE,
        scenario_family: selectedScenarioFamily,
        scenario: filters?.scenario || undefined,
    }), [filters?.scenario, selectedScenarioFamily]);
    const heatAvailability = useClimateMapFilters(
        heatAvailabilityParams,
        Boolean(filters?.scenario && selectedScenarioFamily),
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
    const displayedFilters = filters ? { ...filters, projectionYear } : null;

    useEffect(() => {
        if (!reference.data || !scenarios.data || filters) return;
        const defaults = defaultDashboardFilters(reference.data, scenarios.data);
        queueMicrotask(() => setFilters(defaults));
    }, [reference.data, scenarios.data, filters]);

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
            const dashboardQueries = toDashboardQueries(submitted, combos);
            const heatYears = heatAvailability.data?.options.years;
            const heatIsAvailable = !heatAvailability.isFetching &&
                heatYears?.includes(dashboardQueries.heat.year);
            return {...dashboardQueries, heat: heatIsAvailable ? dashboardQueries.heat : null};
        },
        [submitted, combos, heatAvailability.data, heatAvailability.isFetching]
    );
    const baseline = useMapPoints(queries?.baseline ?? null);
    const future = useMapPoints(queries?.future ?? null);
    const heat = useMapPoints(queries?.heat ?? null);


    const layers = useMemo(() => riskLayers.data?.layers ?? [], [riskLayers.data]);
    const sectors = useMemo(() => toSectorRisks(layers, 6, locale), [layers, locale]);
    const priority = useMemo(() => toPriorityGovernorates(queries ? heat.data : undefined, 6, locale), [queries, heat.data, locale]);
    const changes = useMemo(
        () => (queries ? toClimateChanges(baseline.data, future.data, 4, locale) : []),
        [queries, baseline.data, future.data, locale]
    );

    const alerts = useMemo(
        () =>
            submitted ? buildAlerts(priority, {
                year: Number(submitted.projectionYear),
                month: Number(submitted.month),
                scenario: submitted.scenario,
            }, locale)
                : [],
        [submitted, priority, locale]
    );

    const filterConfigs = useMemo(
        () => buildDashboardFilterConfigs(
            reference.data,
            combos,
            futureYears ?? [],
            futureAvailability.isFetching || !futureAvailability.data,
            locale,
        ),
        [reference.data, combos, futureYears, futureAvailability.isFetching, futureAvailability.data, locale]
    );

    const handleFilterChange =(id: string, value: string | null) =>
        setFilters((prev) => (prev ? {...prev, [id]: value} : prev));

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
    const isFetching = baseline.isFetching || future.isFetching || heat.isFetching;
    const loadError = reference.error ?? scenarios.error ?? riskLayers.error ?? futureAvailability.error ?? heatAvailability.error ?? baseline.error ?? future.error ?? heat.error;

    const retry = () => {
        [reference, scenarios, riskLayers, futureAvailability, heatAvailability, baseline, future, heat].forEach((q) => q.isError && q.refetch());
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
                        description={`Governorates ranked by projected days above ${HEAT_THRESHOLD}°C`}
                        unitLabel={`days above ${HEAT_THRESHOLD}°C`}
                    />
                </div>
                <div className="grid gap-7 lg:grid-cols-[768fr_384fr]">
                    <ClimateChanges
                        changes={changes}
                        description={
                            submitted ? `Reference ${submitted.referenceYear} → Projected ${submitted.projectionYear}`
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
