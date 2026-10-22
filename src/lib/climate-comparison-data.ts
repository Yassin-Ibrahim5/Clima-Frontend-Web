import type {FilterOption} from "@/components/shared-components/FilterSelect";

export const SIDE_COLORS = [
    "#1F9261", // Brand Green (Baseline default)
    "#2563EB", // Blue
    "#EA580C", // Orange
    "#9333EA", // Purple
    "#D97706", // Amber
    "#0891B2", // Cyan
    "#DC2626", // Red
    "#4F46E5", // Indigo
];

export interface PresetItem {
    id: "periods" | "govs" | "hist-fut" | "scen" | "months";
    label: string;
    description: string;
}

export const COMPARISON_PRESETS: PresetItem[] = [
    {
        id: "periods",
        label: "Period vs Period",
        description: "Compare historical 1991–2020 with recent 2021–2024",
    },
    {
        id: "govs",
        label: "Governorate vs Governorate",
        description: "Compare multiple governorates over the same baseline period",
    },
    {
        id: "hist-fut",
        label: "Historical vs Future",
        description: "Compare historical observations with future climate projections",
    },
    {
        id: "scen",
        label: "Scenario vs Scenario",
        description: "Compare projections between different emission scenarios (e.g. SSP2-4.5 vs SSP5-8.5)",
    },
    {
        id: "months",
        label: "Month vs Month",
        description: "Compare seasonality across different months (e.g. January vs July)",
    },
];

export const MONTH_OPTIONS: FilterOption[] = [
    {value: "all", label: "All months (Annual)"},
    {value: "1", label: "January"},
    {value: "2", label: "February"},
    {value: "3", label: "March"},
    {value: "4", label: "April"},
    {value: "5", label: "May"},
    {value: "6", label: "June"},
    {value: "7", label: "July"},
    {value: "8", label: "August"},
    {value: "9", label: "September"},
    {value: "10", label: "October"},
    {value: "11", label: "November"},
    {value: "12", label: "December"},
];

export const SIDE_MONTH_OPTIONS: FilterOption[] = [
    {value: "", label: "Same as global"},
    ...MONTH_OPTIONS,
];
