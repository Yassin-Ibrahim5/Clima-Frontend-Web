import {ChartColumnBig, Cloud, LogOut, Map as MapIcon, RefreshCw, ShieldAlert, Upload, User} from "lucide-react";

// List of arrays containing icons for main navigation, account navigation, and filter options
export const MAIN_NAV = [
    {label: "Dashboard", href: "/dashboard", icon: ChartColumnBig},
    {label: "Comparison", href: "/comparison", icon: RefreshCw},
    {label: "Climate Profile", href: "/climate-profile", icon: Cloud},
    {label: "Interactive Map", href: "/", icon: MapIcon},
    {label: "Risk Map", href: "/risk-map", icon: ShieldAlert},
    {label: "Risk Upload", href: "/risk-upload", icon: Upload},
]

export const ACCOUNT_NAV = [
    {label: "Profile", href: "/profile", icon: User},
    {label: "Log Out", href: "/logout", icon: LogOut},
]

export const FILTERS = [
    {id: "dataType", label: "Data Type", options: []},
    {id: "year", label: "Year", options: []},
    {id: "month", label: "Month", options: []},
    {id: "governorate", label: "Governorate", options: []},
    {id: "climateMetric", label: "Climate Metric", options: []},
    {id: "scenario", label: "Scenario", options: []},
    {id: "temporalResolution", label: "Temporal Resolution", options: []},
    {id: "day", label: "Day", options: []},
    {id: "hour", label: "Hour", options: []},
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