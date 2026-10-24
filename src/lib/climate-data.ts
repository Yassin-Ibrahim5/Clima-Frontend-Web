import {ChartColumnBig, Cloud, LogOut, Map as MapIcon, Scale, ShieldAlert, Upload, User} from "lucide-react";

// List of arrays containing icons for main navigation, account navigation, and filter options
export const MAIN_NAV = [
    {label: "Interactive Map", href: "/", icon: MapIcon},
    {label: "Risk Map", href: "/risk-map", icon: ShieldAlert},
    {label: "Climate Profile", href: "/climate-profile", icon: Cloud},
    {label: "Comparison", href: "/comparison", icon: Scale},
    {label: "Dashboard", href: "/dashboard", icon: ChartColumnBig},
    {label: "Risk Upload", href: "/risk-upload", icon: Upload},
    {label: "NetCDF Upload", href: "/netcdf-upload", icon: Upload},
]

export const ACCOUNT_NAV = [
    {label: "Profile", href: "/profile", icon: User},
    {label: "Log Out", href: "/logout", icon: LogOut},
]

export const FILTERS = [
    {
        id: "dataType", label: "Data Type", options: [
            {value: "historical", label: "Historical Data"},
            {value: "projected", label: "Projected Data"},
        ]
    },
    {id: "year", label: "Year", options: [
            { value: "2020", label: "2020" },
            { value: "2030", label: "2030" },
            { value: "2050", label: "2050" },
            { value: "2070", label: "2070" },
            { value: "2100", label: "2100" }
        ]},
    {id: "month", label: "Month", options: [
            { value: "1", label: "January" },
            { value: "4", label: "April" },
            { value: "7", label: "July" },
            { value: "10", label: "October" }
        ]},
    {id: "governorate", label: "Governorate", options: [
            { value: "cairo", label: "Cairo" },
            { value: "alexandria", label: "Alexandria" },
            { value: "aswan", label: "Aswan" },
            { value: "luxor", label: "Luxor" },
            { value: "giza", label: "Giza" }
        ]},
    {id: "climateMetric", label: "Climate Metric", options: [
            { value: "temp_max", label: "Max Temperature (°C)" },
            { value: "temp_min", label: "Min Temperature (°C)" },
            { value: "precip", label: "Precipitation (mm/day)" },
            { value: "humidity", label: "Relative Humidity (%)" }
        ]},
    {id: "scenario", label: "Scenario", options: [
            { value: "ssp126", label: "SSP1-2.6 (Low Emissions)" },
            { value: "ssp245", label: "SSP2-4.5 (Intermediate)" },
            { value: "ssp585", label: "SSP5-8.5 (Very High)" }
        ]},
    {id: "temporalResolution", label: "Temporal Resolution", options: [
            { value: "daily", label: "Daily" },
            { value: "monthly", label: "Monthly" },
            { value: "annual", label: "Annual" }
        ]},
    {id: "day", label: "Day", options: [
            { value: "1", label: "1st of Month" },
            { value: "15", label: "15th of Month" },
            { value: "30", label: "End of Month" }
        ]},
    {id: "hour", label: "Hour", options: [
            { value: "00", label: "00:00 (Midnight)" },
            { value: "06", label: "06:00 (Morning)" },
            { value: "12", label: "12:00 (Noon)" },
            { value: "18", label: "18:00 (Evening)" }
        ]},
]

// Arrays for map layers and legend
export const MAP_LAYERS = [
    {id: "osm", label: "OpenStreetMap"},
    {id: "satellite", label: "Google Satellite"},
    {id: "governorates", label: "Governorate Data"},
    {id: "protectedAreas", label: "Natural Protected Areas"},
]

export const LEGEND = [
    {label: "Very Scarce", range: "0 - 11.7 mm/day", color: "#F8E9C7"},
    {label: "Low", range: "11.7 - 23.4 mm/day", color: "#BAE2D1"},
    {label: "Medium", range: "23.4 - 35.1 mm/day", color: "#41B6C4"},
    {label: "High", range: "35.1 - 46.8 mm/day", color: "#2C7FB8"},
    {label: "Very Heavy", range: "46.8 - 58.5 mm/day", color: "#253494"},
]