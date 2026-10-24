import type {FilterConfig} from "@/components/shared-components/FilterBar";
import {FilterOption} from "@/components/shared-components/FilterSelect";

export interface ChartSeries {
    key: string;
    label: string;
    color: string;
}

export type MonthlyTemperature = {
    month: string;
    reference: number | null;
    projected: number | null;
}

export type AnnualTemperature = {
    year: string;
    temperature: number;
}

export interface SeasonStat {
    name: string;
    months: string;
    from: string;
    value: string;
    change: string;
}

export interface Extreme {
    label: string;
    value: string;
}

export interface ClimateVariableRow {
    variable: string;
    base: string;
    future: string;
    change: string;
}

export const FILTERS: FilterConfig[] = [
    {id: "governorate", label: "Governorate", options: []},
    {id: "climateMetric", label: "Climate Metric", options: []},
    {id: "scenario", label: "Scenario", options: []},
]

export const YEAR_OPTIONS: FilterOption[] = Array.from({length: 201}, (_, i) => {
    const year = String(1900 + i);
    return {value: year, label: year};
});

export const MONTHLY_SERIES: ChartSeries[] = [
    {key: "reference", label: "Reference", color: "var(--color-red-500)"},
    {key: "projected", label: "Projected", color: "var(--color-emerald-600)"},
];

// TODO: replace with api data
export const MONTHLY_TEMPERATURE: MonthlyTemperature[] = [
    {month: "Jan", reference: 17, projected: 18.5},
    {month: "Feb", reference: 19, projected: 20.5},
    {month: "Mar", reference: 23, projected: 24.5},
    {month: "Apr", reference: 28, projected: 29.5},
    {month: "May", reference: 32, projected: 33.5},
    {month: "Jun", reference: 35, projected: 36.5},
]

export const ANNUAL_SERIES: ChartSeries[] = [
    {key: "temperature", label: "Annual average", color: "var(--color-red-500)"},
]

export const ANNUAL_TEMPERATURE: AnnualTemperature[] = [
    {year: "1990", temperature: 24},
    {year: "1995", temperature: 24.5},
    {year: "2003", temperature: 25.2},
    {year: "2005", temperature: 25.6},
    {year: "2008", temperature: 26.3},
    {year: "2015", temperature: 27},
]

export const ANALYTICS_SUMMARY =
    "Aswan is projected to be 1.5°C warmer in 2041–2060 than in 1991–2020 under SSP2-4.5. The biggest increase is in July (+1.9°C), and the smallest is in January (+1.1°C).";

export const SEASONS: SeasonStat[] = [
    {name: "Winter", months: "Dec - Feb", from: "18.8 °C", value: "20.3°C", change: "+2.3%"},
    {name: "Spring", months: "Mar - May", from: "12.5 °C", value: "20.3°C", change: "+2.3%"},
    {name: "Summer", months: "Jun - Aug", from: "25.0 °C", value: "20.3°C", change: "+2.3%"},
    {name: "Autumn", months: "Sep - Nov", from: "15.2 °C", value: "20.3°C", change: "+2.3%"},
]

export const EXTREMES: Extreme[] = [
    {label: "Historical minimum", value: "20.3°C"},
    {label: "Historical maximum", value: "35.7°C"},
    {label: "Future Minimum", value: "27.5°C"},
    {label: "Future Maximum", value: "15.4°C"},
]


export const TECHNICAL_OVERVIEW: ClimateVariableRow[] = [
    {variable: "Precipitation (pr)", base: "3.6 mm/day", future: "34.6 mm/day", change: "+20%"},
    {variable: "Temperature (avg)", base: "15.2 °C", future: "20.5 °C", change: "+10%"},
    {variable: "Humidity (avg)", base: "65%", future: "70%", change: "+5%"},
    {variable: "Wind Speed (avg)", base: "12 km/h", future: "15 km/h", change: "+5%"},
    {variable: "Sunshine Hours", base: "8 hours", future: "10 hours", change: "+25%"},
    {variable: "Cloud Cover", base: "75%", future: "60%", change: "-20%"},
    {variable: "Air Pressure", base: "1012 hPa", future: "1015 hPa", change: "+0.3%"},
    {variable: "Dew Point", base: "10 °C", future: "12 °C", change: "+10%"},
    {variable: "Visibility", base: "10 km", future: "15 km", change: "+50%"},
    {variable: "UV Index", base: "5", future: "6", change: "+20%"},
    {variable: "Frost Days", base: "5 days", future: "3 days", change: "-40%"},
    {variable: "Snowfall", base: "10 cm", future: "15 cm", change: "+50%"},
    {variable: "Storm Events", base: "2 events", future: "3 events", change: "+50%"},
];

