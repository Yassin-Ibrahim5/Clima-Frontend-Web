"use client";

import {useEffect} from "react";
import {Copy, Trash2} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import type {CompareOptions, CompareGeographiesParams} from "@/lib/api";
import {useCompareGeographies} from "@/hooks/use-climate-comparison";
import {ALL_COMPARISON_FILTER_VALUE, type ComparisonSideForm} from "@/lib/mappers/comparison";
import {cn} from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

interface ComparisonSideCardProps {
    side: ComparisonSideForm;
    index: number;
    color: string;
    canDelete: boolean;
    canDuplicate: boolean;
    variableCode: string;
    options?: CompareOptions;
    dynamicLabel: string;
    dynamicLabelDetails: string;
    onChange: (id: string, updates: Partial<ComparisonSideForm>) => void;
    onMonthChange: (id: string, month: string) => void;
    onDuplicate: (index: number) => void;
    onDelete: (index: number) => void;
}

function uniqueOptions(values: Array<string | null | undefined>, emptyLabel: string): FilterOption[] {
    return [
        {value: "", label: emptyLabel},
        ...Array.from(new Set(values.filter((value): value is string => Boolean(value))))
            .sort((a, b) => a.localeCompare(b))
            .map((value) => ({value, label: value})),
    ];
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function clampYear(value: number, years: number[]): number {
    return years.reduce(
        (closest, year) => Math.abs(year - value) < Math.abs(closest - value) ? year : closest,
        years[0]
    );
}

export function ComparisonSideCard({
    side,
    index,
    color,
    canDelete,
    canDuplicate,
    variableCode,
    options,
    dynamicLabel,
    dynamicLabelDetails,
    onChange,
    onMonthChange,
    onDuplicate,
    onDelete,
}: ComparisonSideCardProps) {
    const {t, locale} = useLocale();
    const isBaseline = index === 0;
    const sourceOptions: FilterOption[] = [
        {value: "historical", label: t("Historical")},
        {value: "future", label: t("Future Projection")},
    ];

    const historicalCombinations = (options?.historical_combinations ?? []).filter(
        (item) => item.variable === variableCode
    );
    const variableFutureCombinations = (options?.future_combinations ?? []).filter(
        (item) => item.variable === variableCode
    );
    const geographyTypes = side.source === "historical"
        ? Array.from(new Set(historicalCombinations.map((item) => item.dataset)))
        : Array.from(new Set(variableFutureCombinations.map((item) => item.geography_type)));
    const defaultGeographyType = geographyTypes.includes("governorate")
        ? "governorate"
        : geographyTypes[0] ?? "governorate";
    const selectedGeographyType = geographyTypes.includes(side.geographyType)
        ? side.geographyType
        : defaultGeographyType;

    const futureCombinations = variableFutureCombinations.filter(
        (item) => item.geography_type === selectedGeographyType
    );
    const scenarioOptions = uniqueOptions(futureCombinations.map((item) => item.scenario), t("Select scenario"));
    const scenarios = scenarioOptions.map((item) => item.value).filter(Boolean);
    const selectedScenario = scenarios.includes(side.scenario)
        ? side.scenario
        : scenarios.length === 1 ? scenarios[0] : "";
    const scenarioCandidates = futureCombinations.filter(
        (item) => !selectedScenario || item.scenario === selectedScenario
    );
    const scenarioFamilies = Array.from(new Set(scenarioCandidates.map((item) => item.scenario_family)));
    const selectedScenarioFamily = selectedScenario
        ? scenarioFamilies.includes(side.scenarioFamily)
            ? side.scenarioFamily
            : scenarioFamilies[0] ?? ""
        : "";
    const scenarioCombinations = scenarioCandidates.filter(
        (item) => !selectedScenarioFamily || item.scenario_family === selectedScenarioFamily
    );

    const resolutionOptions = uniqueOptions(
        scenarioCombinations.map((item) => item.temporal_resolution),
        t("Select resolution")
    );
    const resolutions = resolutionOptions.map((item) => item.value).filter(Boolean);
    const selectedResolution = resolutions.includes(side.temporalResolution)
        ? side.temporalResolution
        : resolutions.length === 1 ? resolutions[0] as ComparisonSideForm["temporalResolution"] : "";
    const hasLocationSelection = Boolean(side.geographyCode);
    const baseGeographyParams: CompareGeographiesParams | null = variableCode && selectedGeographyType
        ? {source: side.source, variable: variableCode, geography_type: selectedGeographyType, month: "all"}
        : null;
    const geographyOptionsQuery = useCompareGeographies(baseGeographyParams);
    const availableGeographies = geographyOptionsQuery.data?.geographies ?? [];
    const geographyOptions: FilterOption[] = [
        {
            value: ALL_COMPARISON_FILTER_VALUE,
            label: t("All matching locations ({count} records)", {
                count: availableGeographies.reduce((total, item) => total + item.record_count, 0).toLocaleString(),
            }),
        },
        ...availableGeographies.map((item) => ({
            value: item.geography_code,
            label: `${locale === "ar" ? item.name_ar : item.name_en} (${item.record_count.toLocaleString()})`,
        })),
    ];
    const selectedLocationParams = side.geographyCode && side.geographyCode !== ALL_COMPARISON_FILTER_VALUE
        ? {geography_code: side.geographyCode}
        : {};
    const selectedFutureParams = side.source === "future" && hasLocationSelection
        ? {
              ...(selectedScenarioFamily ? {scenario_family: selectedScenarioFamily} : {}),
              ...(selectedScenario ? {scenario: selectedScenario} : {}),
              ...(selectedResolution ? {temporal_resolution: selectedResolution as CompareGeographiesParams["temporal_resolution"]} : {}),
          }
        : {};
    const hasFuturePrerequisites = side.source !== "future" || Boolean(selectedScenario && selectedResolution);
    const yearOptionsParams: CompareGeographiesParams | null = baseGeographyParams && hasLocationSelection && hasFuturePrerequisites
        ? {...baseGeographyParams, ...selectedLocationParams, ...selectedFutureParams}
        : null;
    const yearOptionsQuery = useCompareGeographies(yearOptionsParams);
    const yearValues = yearOptionsQuery.data?.available_years ?? [];
    const hasStartYearSelection = hasLocationSelection && hasFuturePrerequisites &&
        side.startYear > 0 && yearValues.includes(side.startYear);
    const hasEndYearSelection = hasStartYearSelection && side.endYear > 0 &&
        yearValues.includes(side.endYear) && side.endYear >= side.startYear;
    const monthOptionsParams: CompareGeographiesParams | null = yearOptionsParams && hasEndYearSelection
        ? {
              ...yearOptionsParams,
              start_year: side.startYear,
              end_year: side.endYear,
          }
        : null;
    const monthOptionsQuery = useCompareGeographies(monthOptionsParams);
    const availableMonths = monthOptionsQuery.data?.available_months ?? [];
    const hasMonthSelection = hasEndYearSelection && availableMonths.length > 0 && (
        side.month === "all" || availableMonths.includes(Number(side.month))
    );
    const needsDayOrHourOptions = side.temporalResolution === "daily" || side.temporalResolution === "hourly";
    const detailParams: CompareGeographiesParams | null = monthOptionsParams && hasMonthSelection &&
        side.source === "future" && needsDayOrHourOptions
        ? {
              ...monthOptionsParams,
              month: !side.month || side.month === "all" ? "all" : Number(side.month),
              ...(side.day ? {day: Number(side.day)} : {}),
              ...(side.hour ? {hour: Number(side.hour)} : {}),
              ...(side.futureSource ? {future_source: side.futureSource} : {}),
              ...(side.dataQuality ? {data_quality: side.dataQuality} : {}),
              ...(side.method ? {method: side.method} : {}),
          }
        : null;
    const detailQuery = useCompareGeographies(detailParams);
    const availableDays = detailQuery.data?.available_days ?? [];
    const availableHours = detailQuery.data?.available_hours ?? [];
    const hasDaySelectionForHour = Boolean(side.day) || availableDays.length <= 1;

    useEffect(() => {
        const updates: Partial<ComparisonSideForm> = {};
        if (selectedGeographyType && selectedGeographyType !== side.geographyType) {
            updates.geographyType = selectedGeographyType;
            if (side.geographyCode !== ALL_COMPARISON_FILTER_VALUE) updates.geographyCode = "";
        }

        if (side.source === "future" && selectedGeographyType && hasLocationSelection) {
            if (selectedScenario !== side.scenario) updates.scenario = selectedScenario;
            if (selectedScenario && selectedScenarioFamily !== side.scenarioFamily) {
                updates.scenarioFamily = selectedScenarioFamily;
            }
            if (selectedResolution && selectedResolution !== side.temporalResolution) {
                updates.temporalResolution = selectedResolution as ComparisonSideForm["temporalResolution"];
            }
        }

        if (!yearOptionsQuery.isFetching && yearOptionsQuery.data?.available_years.length) {
            const years = yearOptionsQuery.data.available_years;
            const minYear = years[0];
            const maxYear = years[years.length - 1];
            if (side.startYear > 0 && side.endYear > 0 &&
                (!years.includes(side.startYear) || !years.includes(side.endYear))) {
                if (side.endYear < minYear || side.startYear > maxYear) {
                    updates.startYear = minYear;
                    updates.endYear = maxYear;
                } else {
                    updates.startYear = clampYear(side.startYear, years);
                    updates.endYear = clampYear(side.endYear, years);
                }
            } else {
                if (side.startYear > 0 && !years.includes(side.startYear)) updates.startYear = clampYear(side.startYear, years);
                if (side.endYear > 0 && !years.includes(side.endYear)) updates.endYear = clampYear(side.endYear, years);
            }
        }

        if (!monthOptionsQuery.isFetching && monthOptionsQuery.data) {
            if (side.month && side.month !== "all" && !monthOptionsQuery.data.available_months.includes(Number(side.month))) {
                updates.month = "all";
            }
        }
        if (!detailQuery.isFetching && detailQuery.data) {
            if (side.day && !detailQuery.data.available_days.includes(Number(side.day))) updates.day = "";
            if (side.hour && !detailQuery.data.available_hours.includes(Number(side.hour))) updates.hour = "";
        }
        if (
            !geographyOptionsQuery.isFetching && geographyOptionsQuery.data && side.geographyCode &&
            side.geographyCode !== ALL_COMPARISON_FILTER_VALUE &&
            !availableGeographies.some((item) => item.geography_code === side.geographyCode)
        ) {
            updates.geographyCode = "";
        }

        const hasChanges = Object.entries(updates).some(([key, value]) =>
            !Object.is(side[key as keyof ComparisonSideForm], value)
        );
        if (hasChanges) onChange(side.id, updates);
    }, [
        side,
        onChange,
        selectedGeographyType,
        selectedScenario,
        selectedScenarioFamily,
        selectedResolution,
        hasLocationSelection,
        yearOptionsQuery.isFetching,
        yearOptionsQuery.data,
        monthOptionsQuery.isFetching,
        monthOptionsQuery.data,
        detailQuery.isFetching,
        detailQuery.data,
        geographyOptionsQuery.isFetching,
        geographyOptionsQuery.data,
        availableGeographies,
    ]);

    const sideMonthOptions: FilterOption[] = [
        {value: "all", label: t("All months")},
        ...(monthOptionsQuery.data?.available_months ?? []).map((month) => ({
            value: String(month),
            label: t(MONTH_NAMES[month - 1] ?? String(month)),
        })),
    ];
    const yearOptions = yearValues.map((year) => ({value: String(year), label: String(year)}));
    const startYearOptions = [{value: "", label: t("Select start year")}, ...yearOptions];
    const endYearOptions = [
        {value: "", label: t("Select end year")},
        ...yearOptions.filter((option) => !side.startYear || Number(option.value) >= side.startYear),
    ];
    const dayOptions = [
        {value: "", label: t("All days")},
        ...availableDays.map((day) => ({value: String(day), label: String(day)})),
    ];
    const hourOptions = [
        {value: "", label: t("All hours")},
        ...availableHours.map((hour) => ({value: String(hour), label: `${hour}:00`})),
    ];

    const changeSource = (value: string) => {
        if (value !== "historical" && value !== "future") return;
        onChange(side.id, {
            source: value,
            geographyType: "",
            geographyCode: "",
            startYear: 0,
            endYear: 0,
            month: "",
            scenarioFamily: "",
            scenario: "",
            modelName: "",
            ensembleMember: "",
            temporalResolution: "",
            day: "",
            hour: "",
            dataSource: "",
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
                    <FilterSelect id={`source_${side.id}`} label="Data Source" options={sourceOptions} value={side.source} onValueChange={(_, value) => changeSource(value)} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Location")}</label>
                    <FilterSelect
                        id={`geography_${side.id}`}
                        label="Location"
                        options={geographyOptions}
                        value={side.geographyCode}
                        disabled={geographyOptionsQuery.isFetching || !availableGeographies.length}
                        onValueChange={(_, value) => onChange(side.id, {geographyCode: value})}
                    />
                    {geographyOptionsQuery.isError && <span className="text-[10px] text-red-700">{t("Could not load locations for these filters.")}</span>}
                </div>
                {side.source === "future" && (
                    <>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Scenario")}</label>
                            <FilterSelect id={`scenario_${side.id}`} label="Scenario" options={scenarioOptions} value={hasLocationSelection ? selectedScenario : ""} disabled={!hasLocationSelection || !scenarios.length} onValueChange={(_, value) => onChange(side.id, {scenario: value})} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Resolution")}</label>
                            <FilterSelect id={`resolution_${side.id}`} label="Resolution" options={resolutionOptions} value={hasLocationSelection && selectedScenario ? selectedResolution : ""} disabled={!hasLocationSelection || !selectedScenario || !resolutions.length || detailQuery.isFetching} onValueChange={(_, value) => onChange(side.id, {temporalResolution: value as ComparisonSideForm["temporalResolution"], day: "", hour: "", modelName: "", ensembleMember: ""})} />
                        </div>
                    </>
                )}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Start Year")}</label>
                    <select
                        id={`start_year_${side.id}`}
                        aria-label={t("Start Year")}
                        className="h-10 w-full rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-xs text-gray-950 shadow-none outline-none focus-visible:border-gray-500 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-background dark:text-foreground"
                        value={side.startYear ? String(side.startYear) : ""}
                        disabled={!hasLocationSelection || !hasFuturePrerequisites || !yearOptions.length || yearOptionsQuery.isFetching}
                        onChange={(event) => onChange(side.id, {startYear: Number(event.currentTarget.value)})}
                    >
                        {startYearOptions.map((option) => <option key={option.value || "placeholder"} value={option.value}>{option.label}</option>)}
                    </select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("End Year")}</label>
                    <select
                        id={`end_year_${side.id}`}
                        aria-label={t("End Year")}
                        className="h-10 w-full rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-xs text-gray-950 shadow-none outline-none focus-visible:border-gray-500 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-background dark:text-foreground"
                        value={side.endYear ? String(side.endYear) : ""}
                        disabled={!hasStartYearSelection || !yearOptions.length || yearOptionsQuery.isFetching}
                        onChange={(event) => onChange(side.id, {endYear: Number(event.currentTarget.value)})}
                    >
                        {endYearOptions.map((option) => <option key={option.value || "placeholder"} value={option.value}>{option.label}</option>)}
                    </select>
                </div>
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">{t("Month")}</label>
                    <FilterSelect id={`month_${side.id}`} label="Month" options={sideMonthOptions} value={side.month} disabled={!hasEndYearSelection || monthOptionsQuery.isFetching || !availableMonths.length || !variableCode || !selectedGeographyType} onValueChange={(_, value) => onMonthChange(side.id, value)} />
                </div>

                {side.source === "future" && (
                    <>
                        {(side.temporalResolution === "daily" || side.temporalResolution === "hourly") && (
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-700">{t("Day (optional)")}</label>
                                <FilterSelect id={`day_${side.id}`} label="Day (optional)" options={dayOptions} value={side.day} disabled={!hasMonthSelection || !detailQuery.data?.available_days.length || detailQuery.isFetching} onValueChange={(_, value) => onChange(side.id, {day: value, hour: ""})} />
                            </div>
                        )}
                        {side.temporalResolution === "hourly" && (
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-700">{t("Hour (0–23, optional)")}</label>
                                <FilterSelect id={`hour_${side.id}`} label="Hour (optional)" options={hourOptions} value={side.hour} disabled={!hasMonthSelection || !hasDaySelectionForHour || !availableHours.length || detailQuery.isFetching} onValueChange={(_, value) => onChange(side.id, {hour: value})} />
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
