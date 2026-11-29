"use client";

import {useEffect} from "react";
import {Copy, Trash2} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import type {ClimateMapCascadeParams, CompareOptions} from "@/lib/api";
import {useClimateMapFilters} from "@/hooks/use-climate-map";
import type {ComparisonSideForm} from "@/lib/mappers/comparison";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

const SOURCE_OPTIONS: FilterOption[] = [
    {value: "historical", label: "Historical"},
    {value: "future", label: "Future Projection"},
];

interface ComparisonSideCardProps {
    side: ComparisonSideForm;
    index: number;
    color: string;
    canDelete: boolean;
    canDuplicate: boolean;
    variableCode: string;
    options?: CompareOptions;
    globalMonthLabel: string;
    globalMonth: string;
    dynamicLabel: string;
    dynamicLabelDetails: string;
    onChange: (id: string, updates: Partial<ComparisonSideForm>) => void;
    onDuplicate: (index: number) => void;
    onDelete: (index: number) => void;
}

function distinctOptions(values: Array<string | null | undefined>, emptyLabel: string): FilterOption[] {
    return [
        {value: "", label: emptyLabel},
        ...Array.from(new Set(values.filter((value): value is string => Boolean(value))))
            .sort((a, b) => a.localeCompare(b))
            .map((value) => ({value, label: value})),
    ];
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function nearestValue(values: number[], target: number): number | undefined {
    return [...values].sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || a - b)[0];
}

export function ComparisonSideCard({
    side,
    index,
    color,
    canDelete,
    canDuplicate,
    variableCode,
    options,
    globalMonthLabel,
    globalMonth,
    dynamicLabel,
    dynamicLabelDetails,
    onChange,
    onDuplicate,
    onDelete,
}: ComparisonSideCardProps) {
    const {t} = useLocale();
    const isBaseline = index === 0;
    const variableFutureCombos = (options?.future_combinations ?? []).filter(
        (item) => item.variable === variableCode
    );
    const futureCombos = variableFutureCombos.filter((item) => item.geography_type === side.geographyType);
    const knownScenarios = [...new Set(futureCombos.map((item) => item.scenario))];
    const selectedScenario = side.scenario && knownScenarios.includes(side.scenario)
        ? side.scenario
        : knownScenarios.length === 1 ? knownScenarios[0] : "";
    const scenarioScoped = futureCombos.filter((item) => !selectedScenario || item.scenario === selectedScenario);
    const knownResolutions = [...new Set(scenarioScoped.map((item) => item.temporal_resolution))];
    const selectedResolution = knownResolutions.includes(side.temporalResolution) ? side.temporalResolution
        : knownResolutions.length === 1 ? knownResolutions[0] : "";

    const cascadeParams: ClimateMapCascadeParams = {
        data_type: side.source,
        variable: variableCode || undefined,
        geography_type: side.geographyType,
    };
    if (side.source === "future") {
        cascadeParams.include_all_families = true;
        if (selectedScenario) cascadeParams.scenario = selectedScenario;
        if (selectedResolution) cascadeParams.temporal_resolution = selectedResolution;
    }
    const cascade = useClimateMapFilters(cascadeParams, Boolean(variableCode));
    const cascadeOptions = cascade.data?.options;

    const selectedYear = cascadeOptions?.years.includes(side.startYear) ? side.startYear : undefined;
    const yearParams: ClimateMapCascadeParams = selectedYear === undefined ? cascadeParams : {...cascadeParams, year: selectedYear};
    const yearCascade = useClimateMapFilters(yearParams, Boolean(variableCode && selectedYear !== undefined));
    const monthValue = side.month || globalMonth;
    const selectedMonth = monthValue !== "" && monthValue !== "all" && yearCascade.data?.options.months.includes(Number(monthValue))
        ? Number(monthValue) : undefined;
    const monthParams: ClimateMapCascadeParams = selectedMonth === undefined ? yearParams : {...yearParams, month: selectedMonth};
    const monthCascade = useClimateMapFilters(monthParams, Boolean(variableCode && selectedYear !== undefined));
    const selectedDay = side.day && monthCascade.data?.options.days.includes(Number(side.day)) ? Number(side.day) : undefined;
    const dayParams: ClimateMapCascadeParams = selectedDay === undefined ? monthParams : {...monthParams, day: selectedDay};
    const dayCascade = useClimateMapFilters(dayParams, Boolean(variableCode && selectedYear !== undefined && selectedMonth !== undefined));

    const scenarioValues = knownScenarios.length
        ? (cascadeOptions?.scenarios ?? knownScenarios).filter((value) => knownScenarios.includes(value))
        : cascadeOptions?.scenarios ?? [];
    const scenarioOptions = distinctOptions(scenarioValues, "Select scenario");
    const resolutionValues = knownResolutions.length
        ? (cascadeOptions?.temporal_resolutions ?? knownResolutions).filter((value) => knownResolutions.includes(value))
        : cascadeOptions?.temporal_resolutions ?? [];
    const resolutionOptions = distinctOptions(resolutionValues, "Select resolution");

    useEffect(() => {
        const updates: Partial<ComparisonSideForm> = {};
        if (side.source === "future" && variableFutureCombos.length && !futureCombos.length) {
            updates.geographyType = variableFutureCombos[0].geography_type;
            updates.geographyCode = "";
        }
        if (cascadeOptions && side.source === "future") {
            if (!side.scenario && cascadeOptions.scenarios.length === 1) updates.scenario = cascadeOptions.scenarios[0];
            if (!cascadeOptions.temporal_resolutions.includes(side.temporalResolution) && cascadeOptions.temporal_resolutions.length === 1) {
                updates.temporalResolution = cascadeOptions.temporal_resolutions[0];
            }
        }
        if (cascadeOptions?.years.length) {
            if (!cascadeOptions.years.includes(side.startYear)) updates.startYear = nearestValue(cascadeOptions.years, side.startYear) ?? side.startYear;
            if (!cascadeOptions.years.includes(side.endYear)) updates.endYear = nearestValue(cascadeOptions.years, side.endYear) ?? side.endYear;
        }
        if (yearCascade.data && side.month && side.month !== "all" && !yearCascade.data.options.months.includes(Number(side.month))) updates.month = "";
        if (monthCascade.data && side.day && !monthCascade.data.options.days.includes(Number(side.day))) updates.day = "";
        if (dayCascade.data && side.hour && !dayCascade.data.options.hours.includes(Number(side.hour))) updates.hour = "";
        if (Object.keys(updates).length) onChange(side.id, updates);
    }, [cascadeOptions, yearCascade.data, monthCascade.data, dayCascade.data, side, onChange, variableFutureCombos, futureCombos]);
    const sideMonthOptions: FilterOption[] = [
        {value: "", label: `${t("Default")} (${globalMonthLabel || t("All months")})`},
        {value: "all", label: t("All months")},
        ...(yearCascade.data?.options.months ?? []).map((month) => ({value: String(month), label: t(MONTH_NAMES[month - 1] ?? String(month))})),
    ];
    const yearOptions = (cascadeOptions?.years ?? []).map((year) => ({value: String(year), label: String(year)}));
    const dayOptions = [{value: "", label: t("All days")}, ...(monthCascade.data?.options.days ?? []).map((day) => ({value: String(day), label: String(day)}))];
    const hourOptions = [{value: "", label: t("All hours")}, ...(dayCascade.data?.options.hours ?? []).map((hour) => ({value: String(hour), label: `${hour}:00`}))];

    const changeSource = (value: string) => {
        if (value !== "historical" && value !== "future") return;
        onChange(side.id, {
            source: value,
        geographyType: value === "historical" ? "governorate" : (variableFutureCombos[0]?.geography_type ?? "governorate"),
            geographyCode: "",
            scenarioFamily: "",
            scenario: "",
            modelName: "",
            ensembleMember: "",
            temporalResolution: "monthly",
            day: "",
            hour: "",
            dataMode: "",
            futureSource: "",
            dataQuality: "",
            method: "",
        });
    };

    return (
        <div
            className={cn(
                "relative flex flex-col gap-3 rounded-2xl border p-4 bg-white shadow-2xs transition-all",
                isBaseline
                    ? "border-[#1F9261] ring-1 ring-[#1F9261]/20 bg-emerald-50/10"
                    : "border-gray-300 hover:border-gray-400"
            )}
        >
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2">
                    <span aria-hidden="true" className="h-3 w-3 rounded-full shrink-0 shadow-2xs" style={{backgroundColor: color}} />
                    <span className="text-sm font-semibold text-gray-900">{t("Side")} {index + 1}</span>
                    {isBaseline && <Badge className="bg-[#1F9261] text-white text-[10px] h-5 px-2 font-medium">{t("Baseline")}</Badge>}
                </div>
                <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="sm" disabled={!canDuplicate} onClick={() => onDuplicate(index)} title={t("Duplicate this side")} className="h-7 w-7 p-0 text-gray-500 rounded-lg">
                        <Copy className="h-3.5 w-3.5" /><span className="sr-only">{t("Duplicate")}</span>
                    </Button>
                    <Button type="button" variant="ghost" size="sm" disabled={!canDelete} onClick={() => onDelete(index)} title={t(canDelete ? "Delete this side" : "At least 2 sides are required")} className="h-7 w-7 p-0 text-gray-400 hover:text-red-600 rounded-lg">
                        <Trash2 className="h-3.5 w-3.5" /><span className="sr-only">{t("Delete")}</span>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Dynamic side label")}</label>
                    <div title={dynamicLabelDetails} className="flex min-h-10 items-center rounded-2xl border border-gray-300 bg-gray-50 px-3 py-1.5 text-[11px] leading-4 text-gray-800">
                        <span className="line-clamp-2">{dynamicLabel || (isBaseline ? "Baseline" : `Side ${index + 1}`)}</span>
                    </div>
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Source")}</label>
                    <FilterSelect id={`source_${side.id}`} label="Data Source" options={SOURCE_OPTIONS} value={side.source} onValueChange={(_, value) => changeSource(value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Start Year")}</label>
                    <FilterSelect id={`start_year_${side.id}`} label="Start Year" options={yearOptions} value={String(side.startYear)} disabled={!yearOptions.length || cascade.isFetching} onValueChange={(_, value) => onChange(side.id, {startYear: Number(value)})} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("End Year")}</label>
                    <FilterSelect id={`end_year_${side.id}`} label="End Year" options={yearOptions} value={String(side.endYear)} disabled={!yearOptions.length || cascade.isFetching} onValueChange={(_, value) => onChange(side.id, {endYear: Number(value)})} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Month")}</label>
                    <FilterSelect id={`month_${side.id}`} label="Month" options={sideMonthOptions} value={side.month} disabled={yearCascade.isFetching || !yearCascade.data?.options.months.length} onValueChange={(_, value) => onChange(side.id, {month: value})} />
                </div>

                {side.source === "future" && (
                    <>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Scenario")}</label>
                            <FilterSelect
                                id={`scenario_${side.id}`}
                                label="Scenario"
                                options={scenarioOptions}
                                value={side.scenario}
                                disabled={!scenarioValues.length || cascade.isFetching}
                                onValueChange={(_, value) => {
                                    onChange(side.id, {scenario: value, modelName: "", ensembleMember: "", temporalResolution: "monthly", day: "", hour: ""});
                                }}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Resolution")}</label>
                            <FilterSelect id={`resolution_${side.id}`} label="Resolution" options={resolutionOptions} value={side.temporalResolution} disabled={!resolutionOptions.length || cascade.isFetching} onValueChange={(_, value) => onChange(side.id, {temporalResolution: value as ComparisonSideForm["temporalResolution"], day: "", hour: ""})} />
                        </div>
                        {(side.temporalResolution === "daily" || side.temporalResolution === "hourly") && (
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-700">{t("Day (optional)")}</label>
                                <FilterSelect id={`day_${side.id}`} label="Day (optional)" options={dayOptions} value={side.day} disabled={!monthCascade.data?.options.days.length || monthCascade.isFetching} onValueChange={(_, value) => onChange(side.id, {day: value, hour: ""})} />
                            </div>
                        )}
                        {side.temporalResolution === "hourly" && (
                            <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Hour (0–23, optional)")}</label>
                                <FilterSelect id={`hour_${side.id}`} label="Hour (optional)" options={hourOptions} value={side.hour} disabled={!dayCascade.data?.options.hours.length || dayCascade.isFetching} onValueChange={(_, value) => onChange(side.id, {hour: value})} />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
