"use client";

import React, {useCallback, useEffect, useMemo, useState} from "react";
import {Download, Plus, RefreshCw, Sparkles} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Button} from "@/components/ui/button";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {CardsSkeleton, ErrorNotice} from "@/components/shared-components/QueryStatus";
import {useClimateCompare, useCompareOptions} from "@/hooks/use-climate-comparison";
import {useProfileReference} from "@/hooks/use-climate-profile";
import {COMPARISON_PRESETS, SIDE_COLORS} from "@/lib/climate-comparison-data";
import {
    buildComparisonSideLabel,
    buildDetailedComparisonSideLabel,
    buildComparisonSummary,
    createDefaultSide,
    downloadComparisonCsv,
    generatePresetSides,
    ALL_COMPARISON_FILTER_VALUE,
    toCompareRequest,
    toEnhancedComparisonRows,
    type ComparisonGlobalSettings,
    type ComparisonSideForm,
    type PresetType,
} from "@/lib/mappers/comparison";
import {toVariableOptions} from "@/lib/mappers/profile";
import {ComparisonSideCard} from "@/components/climate-comparison-components/ComparisonSideCard";
import {ComparisonChartsSection} from "@/components/climate-comparison-components/ComparisonChartsSection";
import {ComparisonOverviewCard} from "@/components/climate-comparison-components/ComparisonOverviewCard";
import {useLocale} from "@/components/shared-components/locale-provider";
import {ComparisonAnalyticsCard} from "@/components/climate-comparison-components/ComparisonAnalyticsCard";
import {ComparisonMapCard} from "@/components/climate-comparison-components/ComparisonMapCard";
import type {CompareRequest} from "@/lib/api";
import {cn} from "@/lib/utils";

const EMPTY_GLOBAL: ComparisonGlobalSettings = {
    variable: "",
    aggregation: "average",
};

export default function ClimateComparisons() {
    const {t, locale} = useLocale();
    const reference = useProfileReference();
    const options = useCompareOptions();

    const [globalSettings, setGlobalSettings] = useState<ComparisonGlobalSettings>(EMPTY_GLOBAL);
    const [sides, setSides] = useState<ComparisonSideForm[]>([]);
    const [activePreset, setActivePreset] = useState<PresetType | null>("periods");
    const [formError, setFormError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState<CompareRequest | null>(null);

    const comparison = useClimateCompare(submitted);

    // Initial setup when reference data loads
    useEffect(() => {
        if (!reference.data || !options.data || submitted) return;

        const {variables} = reference.data;
        const defaultVar =
            variables.find((v) => v.code === "tmp")?.code ||
            variables.find((v) => v.code === "tas")?.code ||
            variables[0]?.code ||
            "tmp";
        const initialGlobal: ComparisonGlobalSettings = {
            variable: defaultVar,
            aggregation: "average",
        };

        const initialSides = generatePresetSides("periods", reference.data, options.data, defaultVar);

        setGlobalSettings(initialGlobal);
        setSides(initialSides);
        setActivePreset("periods");
        setFormError(null);
    }, [reference.data, options.data, submitted]);

    // Dropdown options
    const variableOptions = useMemo<FilterOption[]>(
        () => (reference.data ? toVariableOptions(reference.data, locale) : []),
        [reference.data, locale]
    );

    // Handlers
    const handleGlobalChange = (key: keyof ComparisonGlobalSettings, value: string | null) => {
        setFormError(null);
        setGlobalSettings((prev) => ({
            ...prev,
            aggregation: key === "aggregation"
                ? (value ?? "average") as ComparisonGlobalSettings["aggregation"]
                : prev.aggregation,
            variable: key === "variable" ? value ?? "" : prev.variable,
        }));
        if (key === "variable") {
            setSides((previous) => previous.map((side) => ({
                ...side,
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
            })));
        }
    };

    const handleApplyPreset = (presetId: PresetType) => {
        setActivePreset(presetId);
        const presetSides = generatePresetSides(presetId, reference.data, options.data, globalSettings.variable);
        setSides(presetSides);

        const req = toCompareRequest(globalSettings, presetSides);
        if ("error" in req) {
            setFormError(req.error);
            return;
        }
        setFormError(null);
        setSubmitted(req);
    };

    const handleAddSide = () => {
        if (sides.length >= 8) return;
        setActivePreset(null);
        const lastSide = sides[sides.length - 1];
        const newSide = createDefaultSide(
            lastSide
                ? {
                      source: lastSide.source,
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
                      futureSource: lastSide.futureSource,
                      dataQuality: lastSide.dataQuality,
                      method: lastSide.method,
                  }
                : {}
        );
        setSides((prev) => [...prev, newSide]);
    };

    const handleDuplicateSide = (index: number) => {
        if (sides.length >= 8) return;
        setActivePreset(null);
        const sourceSide = sides[index];
        const clone = createDefaultSide({
            ...sourceSide,
            label: sourceSide.label ? `${sourceSide.label} (Copy)` : "",
        });
        setSides((prev) => {
            const next = [...prev];
            next.splice(index + 1, 0, clone);
            return next;
        });
    };

    const handleDeleteSide = (index: number) => {
        if (sides.length <= 2) return;
        setActivePreset(null);
        setSides((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSideChange = useCallback((id: string, updates: Partial<ComparisonSideForm>) => {
        setFormError(null);
        setActivePreset(null);
        setSides((prev) => {
            let changed = false;
            const nextSides = prev.map((s) => {
                if (s.id !== id) return s;
                const next = {...s, ...updates};
                if (updates.geographyType !== undefined && updates.geographyType !== s.geographyType) {
                    if (s.geographyCode !== ALL_COMPARISON_FILTER_VALUE) next.geographyCode = "";
                    next.dataSource = "";
                    next.dataMode = "";
                }
                const locationChanged = updates.geographyCode !== undefined && updates.geographyCode !== s.geographyCode;
                if (locationChanged) {
                    if (updates.startYear === undefined) next.startYear = 0;
                    if (updates.endYear === undefined) next.endYear = 0;
                    if (updates.month === undefined) next.month = "";
                    if (updates.scenarioFamily === undefined) next.scenarioFamily = "";
                    if (updates.scenario === undefined) next.scenario = "";
                    if (updates.temporalResolution === undefined) next.temporalResolution = "";
                    if (updates.day === undefined) next.day = "";
                    if (updates.hour === undefined) next.hour = "";
                }
                const startYearChanged = updates.startYear !== undefined && updates.startYear !== s.startYear;
                const endYearChanged = updates.endYear !== undefined && updates.endYear !== s.endYear;
                if (startYearChanged && updates.endYear === undefined) {
                    next.endYear = 0;
                    next.month = "";
                    next.day = "";
                    next.hour = "";
                } else if (endYearChanged && updates.startYear === undefined) {
                    next.month = "";
                    next.day = "";
                    next.hour = "";
                }
                if (updates.scenarioFamily !== undefined && updates.scenarioFamily !== s.scenarioFamily) {
                    next.modelName = "";
                    next.ensembleMember = "";
                }
                if (updates.scenario !== undefined && updates.scenario !== s.scenario) {
                    next.modelName = "";
                    next.ensembleMember = "";
                    next.startYear = 0;
                    next.endYear = 0;
                    next.month = "";
                    if (updates.temporalResolution === undefined) next.temporalResolution = "";
                    next.day = "";
                    next.hour = "";
                }
                if (updates.temporalResolution && updates.temporalResolution !== s.temporalResolution) {
                    next.startYear = 0;
                    next.endYear = 0;
                    next.month = "";
                    next.day = "";
                    next.hour = "";
                    next.modelName = "";
                    next.ensembleMember = "";
                }
                if (updates.modelName !== undefined && updates.modelName !== s.modelName) {
                    next.ensembleMember = "";
                }
                if (Object.keys(next).some((key) =>
                    !Object.is(next[key as keyof ComparisonSideForm], s[key as keyof ComparisonSideForm])
                )) {
                    changed = true;
                    return next;
                }
                return s;
            });
            return changed ? nextSides : prev;
        });
    }, []);

    const handleSideMonthChange = useCallback((id: string, month: string) => {
        setFormError(null);
        setActivePreset(null);
        setSides((previous) => {
            let changed = false;
            const nextSides = previous.map((side) => {
                if ((month === "all" || side.id === id) && side.month !== month) {
                    changed = true;
                    return {
                        ...side,
                        month,
                        ...(side.source === "future" ? {
                            day: "",
                            hour: "",
                        } : {}),
                    };
                }
                return side;
            });
            return changed ? nextSides : previous;
        });
    }, []);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const req = toCompareRequest(globalSettings, sides);
        if ("error" in req) {
            setFormError(req.error);
            return;
        }
        setFormError(null);
        setSubmitted(req);
    };

    const data = comparison.data;

    const view = useMemo(() => {
        if (!data) return null;
        return {
            rows: toEnhancedComparisonRows(data),
            summary: buildComparisonSummary(data),
            warnings: data.warnings ?? [],
            notes: data.notes ?? [],
        };
    }, [data]);

    const showSkeleton = !data && comparison.isLoading;

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title="Climate Comparisons"
                subtitle="Compare historical and future climate data across locations, periods, and scenarios."
                action={
                    <ActionButton
                        variant="outline"
                        icon={Download}
                        className="w-fit"
                        disabled={!data}
                        onClick={() => data && downloadComparisonCsv(data)}
                    >
                        Export CSV
                    </ActionButton>
                }
            />

            {/* Presets Bar */}
            <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <Sparkles className="h-4 w-4 text-[#1F9261]" />
                        <span>{t("Quick Presets")}</span>
                    <span className="text-xs font-normal text-gray-500">
                        {t("Instant setups for common climate comparison scenarios")}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    {COMPARISON_PRESETS.map((p) => (
                        <Button
                            key={p.id}
                            type="button"
                            variant={activePreset === p.id ? "default" : "outline"}
                            disabled={!reference.data || !options.data || options.isFetching}
                            onClick={() => handleApplyPreset(p.id)}
                            title={t(p.description)}
                            className={cn(
                                "h-8 rounded-xl px-3 text-xs font-medium transition-all shadow-none",
                                activePreset === p.id
                                    ? "bg-[#1F9261] text-white hover:bg-[#177a51] ring-2 ring-[#1F9261]/20 font-semibold"
                                    : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-950"
                            )}
                        >
                            {t(p.label)}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Form Section */}
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
                {/* Global Settings */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">{t("General Settings")}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Climate Variable")}</label>
                            <FilterSelect
                                id="global_variable"
                                label="Climate Variable"
                                options={variableOptions}
                                value={globalSettings.variable}
                                onValueChange={(_, v) => handleGlobalChange("variable", v)}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">{t("Measure")}</label>
                            <FilterSelect
                                id="global_aggregation"
                                label="Measure"
                                options={[
                                    {value: "average", label: "Average value"},
                                    {value: "annual_total", label: "Annual total"},
                                ]}
                                value={globalSettings.aggregation}
                                onValueChange={(_, v) => handleGlobalChange("aggregation", v as ComparisonGlobalSettings["aggregation"])}
                            />
                        </div>
                    </div>
                    {globalSettings.aggregation === "annual_total" && (
                        <p className="mt-3 text-xs text-gray-500">
                            {t("Adds selected records within each year, then averages the yearly totals. Use this for accumulated values such as precipitation.")}
                        </p>
                    )}
                </div>

                {/* Sides List */}
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-gray-900">
                                Comparison Sides
                            </h3>
                            <p className="text-xs text-gray-500">
                                {t("Choose each side's filters in order; the next field unlocks after the previous choice.")}
                                {" "}{t("Side 1 serves as the baseline reference. You can configure between 2 and 8 sides.")}
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={sides.length >= 8}
                            onClick={handleAddSide}
                            className="h-9 gap-1.5 rounded-xl border-gray-300 text-xs font-medium hover:bg-gray-50"
                        >
                            <Plus className="h-4 w-4 text-[#1F9261]" />
                            <span>Add Side ({sides.length}/8)</span>
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {sides.map((side, idx) => (
                            <ComparisonSideCard
                                key={side.id}
                                side={side}
                                index={idx}
                                color={SIDE_COLORS[idx % SIDE_COLORS.length]}
                                canDelete={sides.length > 2}
                                canDuplicate={sides.length < 8}
                                variableCode={globalSettings.variable}
                                options={options.data}
                                dynamicLabel={buildComparisonSideLabel(side)}
                                dynamicLabelDetails={buildDetailedComparisonSideLabel(globalSettings, side, reference.data)}
                                onChange={handleSideChange}
                                onMonthChange={handleSideMonthChange}
                                onDuplicate={handleDuplicateSide}
                                onDelete={handleDeleteSide}
                            />
                        ))}
                    </div>
                </div>

                {/* Submit Action */}
                <div className="flex items-center justify-end gap-3 pt-2">
                    <ActionButton
                        type="submit"
                        icon={RefreshCw}
                        disabled={comparison.isFetching}
                        className="w-auto min-w-36 justify-center"
                    >
                        {comparison.isFetching ? "Calculating..." : "Update Comparison"}
                    </ActionButton>
                </div>
            </form>

            {/* Error & Warning Messages */}
            {formError && (
                <div className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-800">
                    {formError}
                </div>
            )}

            {reference.isError && (
                <div className="mt-4">
                    <ErrorNotice error={reference.error} onRetry={() => reference.refetch()} />
                </div>
            )}
            {options.isError && (
                <div className="mt-4">
                    <ErrorNotice error={options.error} onRetry={() => options.refetch()} />
                </div>
            )}
            {comparison.isError && (
                <div className="mt-4">
                    <ErrorNotice error={comparison.error} onRetry={() => comparison.refetch()} />
                </div>
            )}

            {/* Loading Skeleton */}
            {showSkeleton && (
                <div aria-busy="true" className="mt-8">
                    <CardsSkeleton />
                </div>
            )}

            {/* Results Section */}
            {data && view && (
                <div
                    className={cn(
                        "mt-8 flex flex-col gap-8 transition-opacity duration-200",
                        comparison.isFetching && "opacity-60"
                    )}
                >
                    {/* Visual Charts */}
                    <ComparisonChartsSection
                        data={data}
                        unit={data.variable.unit}
                        variableName={data.variable.name_en || data.variable.code}
                    />

                    <ComparisonMapCard data={data} />

                    {/* Table & Analytics */}
                    <div className="grid gap-6 lg:grid-cols-[65fr_35fr]">
                        <ComparisonOverviewCard
                            rows={view.rows}
                            variableName={data.variable.name_en}
                            unit={data.variable.unit}
                        />
                        <ComparisonAnalyticsCard
                            summary={view.summary}
                            warnings={view.warnings}
                            notes={view.notes}
                            rows={view.rows}
                        />
                    </div>

                    {/* Collapsible Raw API Details for Transparency */}
                  
                </div>
            )}
        </main>
    );
}
