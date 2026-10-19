import {FilterConfig} from "@/components/shared-components/FilterBar";

export type Tone = "success" | "warning" | "danger";
export type Severity = "critical" | "moderate" | "low";

export interface SectorRisk {
    name: string;
    layers: number;
}

export interface GovernorateRisk {
    name: string;
    risks: number;
    tone: Tone;
}

export interface ClimateChange {
    id: string;
    governorate: string;
    from: number;
    to: number;
    delta: number;
    progress: number;
    tone: Tone;
}

export interface AlertItem {
    id: string;
    title: string;
    severity: Severity;
    description: string;
}

// 'options' are placeholders for the time being until they're populated from the API

export const FILTERS: FilterConfig[] = [
    {id: "climateMetric", label: "Climate Metric", options: [
            { value: "temp_max", label: "Max Temperature (°C)" },
            { value: "temp_min", label: "Min Temperature (°C)" },
            { value: "precip", label: "Precipitation (mm/day)" },
            { value: "sea_level", label: "Sea Level Rise (m)" }
        ]},
    {id: "scenario", label: "Scenario", options: [
            { value: "ssp126", label: "SSP1-2.6 (Low Emissions)" },
            { value: "ssp245", label: "SSP2-4.5 (Intermediate)" },
            { value: "ssp585", label: "SSP5-8.5 (Worst Case)" }
        ]},
    {id: "referenceYear", label: "Reference Year", options: [
            { value: "1990", label: "1990 Baseline" },
            { value: "2000", label: "2000 Baseline" },
            { value: "2020", label: "2020 Current" }
        ]},
    {id: "projectionYear", label: "Projection Year", options: [
            { value: "2030", label: "2030 Near-Term" },
            { value: "2050", label: "2050 Mid-Century" },
            { value: "2100", label: "2100 End-Century" }
        ]},
    {id: "month", label: "Month", options: [
            { value: "annual", label: "Annual Average" },
            { value: "summer", label: "Summer (JJA)" },
            { value: "winter", label: "Winter (DJF)" }
        ]},
]

export const SECTOR_AXIS_TICKS = [0, 5, 10, 15, 20, 25];

export const SECTOR_RISKS: SectorRisk[] = [
    { name: "Bio Diversity", layers: 17 },
    { name: "Antiques and Tourism", layers: 25 },
    { name: "Desert and Desertification", layers: 20 },
    { name: "Health", layers: 7 },
    { name: "Flash Floods", layers: 18 },
    { name: "Agriculture", layers: 19 },
]

export const GOVERNORATE_RISKS: GovernorateRisk[] = [
    { name: "Alexandria", risks: 17, tone: "success" },
    { name: "Aswan", risks: 25, tone: "danger" },
    { name: "Sohag", risks: 20, tone: "warning" },
    { name: "Qlyubia", risks: 7, tone: "success" },
    { name: "Cairo", risks: 18, tone: "success" },
    { name: "Giza", risks: 19, tone: "warning" },
]

export const CLIMATE_CHANGES: ClimateChange[] = [
    { id: "aswan-a", governorate: "Aswan", from: 36, to: 43, delta: 8, progress: 91, tone: "danger" },
    { id: "aswan-b", governorate: "Aswan", from: 36, to: 43, delta: 8, progress: 53, tone: "warning" },
    { id: "cairo", governorate: "Cairo", from: 38, to: 45, delta: 7, progress: 44, tone: "success" },
    { id: "luxor", governorate: "Luxor", from: 39, to: 46, delta: 7, progress: 29, tone: "success" },
]


export const ALERTS: AlertItem[] = [
    {
        id: "flood-aswan",
        title: "Flood Risk - Aswan",
        severity: "critical",
        description:
            "Aswan is flagged for elevated flood risk, highlighting the need for continued monitoring and effective flood mitigation measures.",
    },
    {
        id: "heat-cairo",
        title: "Extreme Heat - Cairo",
        severity: "moderate",
        description:
            "Cairo experiences occasional flooding during heavy rains, necessitating the enhancement of drainage systems.",
    },
    {
        id: "flood-luxor",
        title: "Flood Risk - Luxor",
        severity: "low",
        description:
            "While Luxor is generally at low flood risk, it remains essential to maintain infrastructure to mitigate rare flooding occurrences.",
    },
]