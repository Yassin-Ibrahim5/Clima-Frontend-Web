"use client";

import React, {useEffect, useMemo, useState} from "react";
import {Download, Plus, RefreshCw, Sparkles} from "lucide-react";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Button} from "@/components/ui/button";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {CardsSkeleton, ErrorNotice} from "@/components/shared-components/QueryStatus";
import {useClimateCompare, useCompareOptions} from "@/hooks/use-climate-comparison";
import {useProfileReference} from "@/hooks/use-climate-profile";
import {COMPARISON_PRESETS, MONTH_OPTIONS, SIDE_COLORS} from "@/lib/climate-comparison-data";
import {
    buildComparisonSummary,
    createDefaultSide,
    downloadComparisonCsv,
    generatePresetSides,
    toCompareRequest,
    toEnhancedComparisonRows,
    type ComparisonGlobalSettings,
    type ComparisonSideForm,
    type PresetType,
} from "@/lib/mappers/comparison";
import {toGovernorateOptions, toScenarioOptions, toVariableOptions} from "@/lib/mappers/profile";
import {ComparisonSideCard} from "@/components/climate-comparison-components/ComparisonSideCard";
import {ComparisonChartsSection} from "@/components/climate-comparison-components/ComparisonChartsSection";
import {ComparisonOverviewCard} from "@/components/climate-comparison-components/ComparisonOverviewCard";
import {ComparisonAnalyticsCard} from "@/components/climate-comparison-components/ComparisonAnalyticsCard";
import type {CompareRequest} from "@/lib/api";
import {cn} from "@/lib/utils";

const EMPTY_GLOBAL: ComparisonGlobalSettings = {
    variable: "",
    governorate: "",
    month: "all",
};

export default function ClimateComparisons() {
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
        if (!reference.data || submitted) return;

        const {governorates, variables} = reference.data;
        const defaultVar =
            variables.find((v) => v.code === "tmp")?.code ||
            variables.find((v) => v.code === "tas")?.code ||
            variables[0]?.code ||
            "tmp";
        const defaultGov =
            governorates.find((g) => g.code === "cairo")?.code ||
            governorates[0]?.code ||
            "cairo";

        const initialGlobal: ComparisonGlobalSettings = {
            variable: defaultVar,
            governorate: defaultGov,
            month: "all",
        };

        const initialSides = generatePresetSides("periods", reference.data, options.data);

        queueMicrotask(() => {
            setGlobalSettings(initialGlobal);
            setSides(initialSides);
            setActivePreset("periods");

            const req = toCompareRequest(initialGlobal, initialSides);
            if ("error" in req) {
                setFormError(req.error);
                return;
            }
            setFormError(null);
            setSubmitted(req);
        });
    }, [reference.data, options.data, submitted]);

    // Dropdown options
    const variableOptions = useMemo<FilterOption[]>(
        () => (reference.data ? toVariableOptions(reference.data) : []),
        [reference.data]
    );

    const governorateOptions = useMemo<FilterOption[]>(
        () => (reference.data ? toGovernorateOptions(reference.data) : []),
        [reference.data]
    );

    const scenarioOptions = useMemo<FilterOption[]>(
        () => (reference.data ? toScenarioOptions(reference.data) : []),
        [reference.data]
    );

    const globalGovLabel = useMemo(() => {
        const found = governorateOptions.find((g) => g.value === globalSettings.governorate);
        return found ? found.label : globalSettings.governorate;
    }, [governorateOptions, globalSettings.governorate]);

    const globalMonthLabel = useMemo(() => {
        const found = MONTH_OPTIONS.find((m) => m.value === globalSettings.month);
        return found ? found.label : globalSettings.month;
    }, [globalSettings.month]);

    // Handlers
    const handleGlobalChange = (key: keyof ComparisonGlobalSettings, value: string | null) => {
        setGlobalSettings((prev) => ({...prev, [key]: value ?? ""}));
    };

    const handleApplyPreset = (presetId: PresetType) => {
        setActivePreset(presetId);
        const presetSides = generatePresetSides(presetId, reference.data, options.data);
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
                      governorate: lastSide.governorate,
                      startYear: lastSide.startYear,
                      endYear: lastSide.endYear,
                      month: lastSide.month,
                      scenario: lastSide.scenario,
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

    const handleSideChange = (id: string, updates: Partial<ComparisonSideForm>) => {
        setActivePreset(null);
        setSides((prev) =>
            prev.map((s) => (s.id === id ? {...s, ...updates} : s))
        );
    };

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

    const missingFutureGovernorate = useMemo(() => {
        if (!options.data || !submitted) return null;
        const missingCodes = options.data.governorates_without_future_data || [];
        const missingSide = submitted.sides.find(
            (s) => s.source === "future" && s.governorate && missingCodes.includes(s.governorate)
        );
        return missingSide?.governorate ?? null;
    }, [options.data, submitted]);

    const showSkeleton = !data && comparison.isLoading;

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title="Climate Comparisons"
                subtitle="Compare multiple time periods, governorates, future scenarios, and months (up to 8 sides with baseline analysis)."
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
                    <span>Quick Presets</span>
                    <span className="text-xs font-normal text-gray-500">
                        (Instant setups for common climate comparison scenarios)
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                    {COMPARISON_PRESETS.map((p) => (
                        <Button
                            key={p.id}
                            type="button"
                            variant={activePreset === p.id ? "default" : "outline"}
                            onClick={() => handleApplyPreset(p.id)}
                            title={p.description}
                            className={cn(
                                "h-8 rounded-xl px-3 text-xs font-medium transition-all shadow-none",
                                activePreset === p.id
                                    ? "bg-[#1F9261] text-white hover:bg-[#177a51] ring-2 ring-[#1F9261]/20 font-semibold"
                                    : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-950"
                            )}
                        >
                            {p.label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Form Section */}
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-6">
                {/* Global Settings */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3">General Settings</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">Climate Variable</label>
                            <FilterSelect
                                id="global_variable"
                                label="Climate Variable"
                                options={variableOptions}
                                value={globalSettings.variable}
                                onValueChange={(_, v) => handleGlobalChange("variable", v)}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">Default Governorate</label>
                            <FilterSelect
                                id="global_governorate"
                                label="Default Governorate"
                                options={governorateOptions}
                                value={globalSettings.governorate}
                                onValueChange={(_, v) => handleGlobalChange("governorate", v)}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-700">Month</label>
                            <FilterSelect
                                id="global_month"
                                label="Month"
                                options={MONTH_OPTIONS}
                                value={globalSettings.month}
                                onValueChange={(_, v) => handleGlobalChange("month", v)}
                            />
                        </div>
                    </div>
                </div>

                {/* Sides List */}
                <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-gray-900">
                                Comparison Sides
                            </h3>
                            <p className="text-xs text-gray-500">
                                Side 1 serves as the baseline reference. You can configure between 2 and 8 sides.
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
                                governorateOptions={governorateOptions}
                                scenarioOptions={scenarioOptions}
                                globalGovernorateLabel={globalGovLabel}
                                globalMonthLabel={globalMonthLabel}
                                onChange={handleSideChange}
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

            {missingFutureGovernorate && (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-800">
                    Future climate projections are not available for governorate:{" "}
                    <strong>{missingFutureGovernorate}</strong>. Please select another governorate or use historical data.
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
