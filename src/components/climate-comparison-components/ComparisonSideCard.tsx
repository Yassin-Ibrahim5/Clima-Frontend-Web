"use client";

import {Copy, Trash2} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {Button} from "@/components/ui/button";
import {FilterOption, FilterSelect} from "@/components/shared-components/FilterSelect";
import type {ComparisonSideForm} from "@/lib/mappers/comparison";
import {SIDE_MONTH_OPTIONS} from "@/lib/climate-comparison-data";
import {cn} from "@/lib/utils";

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
    governorateOptions: FilterOption[];
    scenarioOptions: FilterOption[];
    globalGovernorateLabel: string;
    globalMonthLabel: string;
    onChange: (id: string, updates: Partial<ComparisonSideForm>) => void;
    onDuplicate: (index: number) => void;
    onDelete: (index: number) => void;
}

export function ComparisonSideCard({
    side,
    index,
    color,
    canDelete,
    canDuplicate,
    governorateOptions,
    scenarioOptions,
    globalGovernorateLabel,
    globalMonthLabel,
    onChange,
    onDuplicate,
    onDelete,
}: ComparisonSideCardProps) {
    const isBaseline = index === 0;

    const sideGovernorateOptions: FilterOption[] = [
        {value: "", label: `Default (${globalGovernorateLabel || "Global"})`},
        ...governorateOptions,
    ];

    const sideMonthOptions: FilterOption[] = [
        {value: "", label: `Default (${globalMonthLabel || "Global"})`},
        ...SIDE_MONTH_OPTIONS.filter((o) => o.value !== ""),
    ];

    return (
        <div
            className={cn(
                "relative flex flex-col gap-3 rounded-2xl border p-4 bg-white shadow-2xs transition-all",
                isBaseline
                    ? "border-[#1F9261] ring-1 ring-[#1F9261]/20 bg-emerald-50/10"
                    : "border-gray-300 hover:border-gray-400"
            )}
        >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                <div className="flex items-center gap-2">
                    <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full shrink-0 shadow-2xs"
                        style={{backgroundColor: color}}
                    />
                    <span className="text-sm font-semibold text-gray-900">
                        Side {index + 1}
                    </span>
                    {isBaseline && (
                        <Badge className="bg-[#1F9261] text-white hover:bg-[#1F9261] text-[10px] h-5 px-2 font-medium">
                            Baseline
                        </Badge>
                    )}
                </div>

                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canDuplicate}
                        onClick={() => onDuplicate(index)}
                        title="Duplicate this side"
                        className="h-7 w-7 p-0 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                    >
                        <Copy className="h-3.5 w-3.5" />
                        <span className="sr-only">Duplicate</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!canDelete}
                        onClick={() => onDelete(index)}
                        title={canDelete ? "Delete this side" : "At least 2 sides are required"}
                        className="h-7 w-7 p-0 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-40"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="sr-only">Delete</span>
                    </Button>
                </div>
            </div>

            {/* Inputs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {/* Custom Label */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">Side Label</label>
                    <input
                        type="text"
                        value={side.label}
                        placeholder={isBaseline ? "Baseline" : `Side ${index + 1}`}
                        onChange={(e) => onChange(side.id, {label: e.target.value})}
                        className="h-10 w-full rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:border-gray-500 focus:outline-hidden focus:ring-2 focus:ring-[#1F9261] focus:ring-offset-2"
                    />
                </div>

                {/* Source */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">Source</label>
                    <FilterSelect
                        id={`source_${side.id}`}
                        label="Data Source"
                        options={SOURCE_OPTIONS}
                        value={side.source}
                        onValueChange={(_, v) => {
                            if (v === "historical" || v === "future") {
                                onChange(side.id, {source: v});
                            }
                        }}
                    />
                </div>

                {/* Governorate */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">Governorate</label>
                    <FilterSelect
                        id={`gov_${side.id}`}
                        label="Governorate"
                        options={sideGovernorateOptions}
                        value={side.governorate}
                        onValueChange={(_, v) => onChange(side.id, {governorate: v ?? ""})}
                    />
                </div>

                {/* Year Range (Start & End) */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">Start Year</label>
                    <input
                        type="number"
                        min={1900}
                        max={2100}
                        value={side.startYear || ""}
                        onChange={(e) => onChange(side.id, {startYear: Number(e.target.value)})}
                        className="h-10 w-full rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:border-gray-500 focus:outline-hidden focus:ring-2 focus:ring-[#1F9261] focus:ring-offset-2"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">End Year</label>
                    <input
                        type="number"
                        min={1900}
                        max={2100}
                        value={side.endYear || ""}
                        onChange={(e) => onChange(side.id, {endYear: Number(e.target.value)})}
                        className="h-10 w-full rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-sm text-gray-950 placeholder:text-gray-400 focus:border-gray-500 focus:outline-hidden focus:ring-2 focus:ring-[#1F9261] focus:ring-offset-2"
                    />
                </div>

                {/* Month Override */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-gray-700">Month</label>
                    <FilterSelect
                        id={`month_${side.id}`}
                        label="Month"
                        options={sideMonthOptions}
                        value={side.month}
                        onValueChange={(_, v) => onChange(side.id, {month: v ?? ""})}
                    />
                </div>

                {/* Future: Scenario */}
                {side.source === "future" && (
                    <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
                        <label className="text-xs font-medium text-amber-900">
                            Projection Scenario <span className="text-red-500">*</span>
                        </label>
                        <FilterSelect
                            id={`scenario_${side.id}`}
                            label="Projection Scenario"
                            options={scenarioOptions}
                            value={side.scenario}
                            onValueChange={(_, v) => onChange(side.id, {scenario: v ?? ""})}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
