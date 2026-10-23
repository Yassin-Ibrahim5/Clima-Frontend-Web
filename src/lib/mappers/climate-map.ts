import {Feature, FeatureCollection, MultiPolygon, Polygon} from "geojson";
import type {
    ExportParams,
    FutureClimateMapParams,
    FutureHeatDaysParams,
    FutureScenario,
    GeographyType,
    MonthParam,
    ProfileReference,
    TemporalResolution
} from "@/lib/api";

import type {FilterConfig, FilterOption} from "@/components/shared-components/FilterSelect";
import type {LegendItem} from "@/components/shared-components/MapLegend";
import {toGovernorateOptions, toVariableOptions, toYearOptions, yearRangesOf} from "@/lib/mappers/profile";

// Types
export type DataType = "historical" | "future" | "heat";
export type Basemap = "osm" | "satellite";
export type MapLayer = "osm" | "satellite" | "governorates" | "protected";


// Keys match the FilterConfig ids, so `values[f.id]` works in FilterBar
export type MapFilters = {
    dataType: DataType;
    year: string;
    month: string;
    governorate: string;
    climateMetric: string;
    scenario: string;
    temporalResolution: string;
    day: string;
    hour: string;
}

// Everything the API request depends on
export type MapQuery = {
    dataType: DataType;
    geography: GeographyType;
    variable: string;
    year: number;
    month: MonthParam;
    scenario: string;
    scenarioFamily?: string;
    resolution: TemporalResolution;
    day?: number;
    hour?: number;
}

// Fields shared by the 3 map endpoints. lat/lon are missing on future data
export interface RawPoint {
    code: string;
    name_en: string;
    value: number;
    unit: string;
    lat?: number | null;
    lon?: number | null;
}

export interface MapPoint {
    geography: GeographyType;
    code: string;
    name: string;
    lat: number;
    lon: number;
    value: number;
    unit: string;
}

export type CoordsLookup = Record<GeographyType, Map<string, [number, number]>>;

// Static options
export const MAP_LAYERS: { id: MapLayer, label: string }[] = [
    {id: "osm", label: "OpenStreetMap"},
    {id: "satellite", label: "Google Satellite"},
    {id: "governorates", label: "Governorate Data"},
    {id: "protected", label: "Natural Protected Areas"},
]

const DATA_TYPE_OPTIONS: FilterOption[] = [
    {value: "historical", label: "Historical"},
    {value: "future", label: "Future Projection"},
    {value: "heat", label: "Future Heat Days"},
]

export const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
export const MONTH_OPTIONS: FilterOption[] = MONTH_NAMES.map((label, i) => ({
    value: String(i + 1),
    label,
}));
const ALL_MONTHS: FilterOption = {value: "all", label: "All Months"};
const DAY_OPTIONS: FilterOption[] = Array.from({length: 31}, (_, i) => ({
    value: String(i + 1),
    label: String(i + 1),
}));
const HOUR_OPTIONS: FilterOption[] = Array.from({length: 24}, (_, i) => ({
    value: String(i),
    label: `${String(i).padStart(2, "0")}:00`,
}));

const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

// Layer helpers

// layers that are ticked when the page loads
export const DEFAULT_LAYERS: MapLayer[] = ["osm", "governorates"];

// selected basemaps, bottom to top (OpenStreetMap, then Satellite)
export const basemapsFor = (layers: MapLayer[]): Basemap[] =>
    (["osm", "satellite"] as const).filter(b => layers.includes(b));


// Scenarios
export const scenarioOptions = (combos: FutureScenario[]): FilterOption[] =>
    [...new Set(combos.map((c) => c.scenario))].map((s) => ({value: s, label: capitalize(s)}));

export const scenarioFamily = (combos: FutureScenario[], scenario: string) =>
    combos.find((c) => c.scenario === scenario)?.scenario_family;

function resolutionOptions(combos: FutureScenario[], scenario: string): FilterOption[] {
    const found = new Set(
        combos.filter((c) => c.scenario === scenario).map((c) => c.temporal_resolution)
    );
    const list = found.size > 0 ? [...found] : ["monthly"];
    return list.map((r) => ({value: r, label: capitalize(r)}));
}

// Filter state
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function defaultYear(type: DataType, ranges: ProfileReference["year_ranges"]): number {
    if (type === "historical") return ranges?.historical.max ?? 2024;
    const target = (type === "heat") ? 2030 : 2050;
    return clamp(target, ranges?.future.min ?? 2025, ranges?.future.max ?? 2100);
}

export function defaultFilters(ref: ProfileReference, combos: FutureScenario[]): MapFilters {
    const scenarios = scenarioOptions(combos);
    return {
        dataType: "historical",
        year: String(defaultYear("historical", yearRangesOf(ref))),
        month: "1",
        governorate: "all",
        climateMetric: ref.variables.find((v) => v.code === "tmp")?.code ?? ref.variables[0]?.code ?? "",
        scenario: scenarios.find((s) => s.value === "SSP2-4.5")?.value ?? scenarios[0]?.value ?? "",
        temporalResolution: "monthly",
        day: "1",
        hour: "0",
    };
}

export function applyFilterChange(
    prev: MapFilters,
    id: string,
    value: string,
    ref: ProfileReference | undefined
): MapFilters {
    const next = {...prev, [id]: value} as MapFilters;

    if (id === "dataType" && ref) {
        const type = value as DataType;
        next.year = String(defaultYear(type, yearRangesOf(ref)));
        next.month = type === "heat" ? "all" : prev.month === "all" ? "1" : prev.month;
        if (type === "heat") {
            // Heat days need a max-temperature variable.
            next.climateMetric = ref.variables.find((v) => v.code === "tmx")?.code ?? prev.climateMetric;
        }
    }
    return next;
}

export function buildFilterConfigs(
    f: MapFilters,
    ref: ProfileReference | undefined,
    combos: FutureScenario[]
): FilterConfig[] {
    const isFuture = f.dataType !== "historical";
    const isHeat = f.dataType === "heat";
    const ranges = yearRangesOf(ref);
    const range = isFuture ? ranges.future : ranges.historical;
    const needsDay = f.dataType === "future" && f.temporalResolution !== "monthly";
    const needsHour = f.dataType === "future" && f.temporalResolution === "hourly";

    return [
        {id: "dataType", label: "Data Type", options: DATA_TYPE_OPTIONS},
        {id: "year", label: "Year", options: toYearOptions(range)},
        {id: "month", label: "Month", options: isHeat ? [ALL_MONTHS, ...MONTH_OPTIONS] : MONTH_OPTIONS},
        {
            id: "governorate",
            label: "Governorate",
            options: [
                {value: "all", label: "All governorates"},
                ...(ref ? toGovernorateOptions(ref) : []),
            ],
        },
        {id: "climateMetric", label: "Climate Metric", options: ref ? toVariableOptions(ref) : []},
        {id: "scenario", label: "Scenario", options: scenarioOptions(combos), disabled: !isFuture},
        {
            id: "temporalResolution",
            label: "Temporal Resolution",
            options: resolutionOptions(combos, f.scenario),
            disabled: !isFuture || isHeat,
        },
        {id: "day", label: "Day", options: DAY_OPTIONS, disabled: !needsDay},
        {id: "hour", label: "Hour", options: HOUR_OPTIONS, disabled: !needsHour},
    ];
}

// Form to Request
export function toMapQuery(f: MapFilters, combos: FutureScenario[]): MapQuery {
    return {
        dataType: f.dataType,
        geography: "governorate", // overridden per data layer by the page
        variable: f.climateMetric,
        year: Number(f.year),
        month: f.month === "all" ? "all" : Number(f.month),
        scenario: f.scenario,
        scenarioFamily: scenarioFamily(combos, f.scenario),
        resolution: (f.temporalResolution || "monthly") as TemporalResolution,
        day: f.day ? Number(f.day) : undefined,
        hour: f.hour ? Number(f.hour) : undefined,
    };
}

export const toHistoricalMapParams = (q: MapQuery) => ({
    variable: q.variable,
    year: q.year,
    month: typeof q.month === "number" ? q.month : 1,
});

export function toFutureMapParams(q: MapQuery): FutureClimateMapParams {
    return {
        geography_type: q.geography,
        variable: q.variable,
        scenario_family: q.scenarioFamily,
        scenario: q.scenario,
        temporal_resolution: q.resolution,
        year: q.year,
        month: typeof q.month === "number" ? q.month : 1,
        // day / hour only apply to finer resolutions
        day: q.resolution !== "monthly" ? q.day : undefined,
        hour: q.resolution === "hourly" ? q.hour : undefined,
    };
}

export function toHeatParams(q: MapQuery): FutureHeatDaysParams {
    return {
        geography_type: q.geography,
        variable: q.variable,
        scenario_family: q.scenarioFamily,
        scenario: q.scenario,
        year: q.year,
        month: q.month,
    };
}

/** Params for the CSV export of the data currently on the map (not available for heat days). */
export function toExportParams(q: MapQuery): ExportParams | null {
    if (q.dataType === "heat" || typeof q.month !== "number") return null;
    if (q.dataType === "historical") {
        return {
            dataset: q.geography === "protected_area" ? "protected_area_historical" : "historical",
            variable: q.variable,
            year: q.year,
            month: q.month,
        };
    }
    return {
        dataset: "future",
        geography_type: q.geography,
        variable: q.variable,
        scenario_family: q.scenarioFamily,
        scenario: q.scenario,
        temporal_resolution: q.resolution,
        year: q.year,
        month: q.month,
    };
}

// ---- Response → map points --------------------------------------------------------

const toNumber = (v: unknown): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

export function toCoordsMap(
    items: { code: string; lat: number | null; lon: number | null }[] | undefined
): Map<string, [number, number]> {
    const map = new Map<string, [number, number]>();
    items?.forEach((i) => {
        const lat = toNumber(i.lat);
        const lon = toNumber(i.lon);
        if (lat != null && lon != null) map.set(i.code, [lat, lon]);
    });
    return map;
}

/** Future / heat-day rows carry no coordinates, so they're joined by `code`. */
export function toMapPoints(
    raw: RawPoint[] | undefined,
    coords: Map<string, [number, number]>,
    geography: GeographyType
): MapPoint[] {
    if (!raw) return [];
    return raw.flatMap((p) => {
        const lat = toNumber(p.lat);
        const lon = toNumber(p.lon);
        const pos: [number, number] | undefined =
            lat != null && lon != null ? [lat, lon] : coords.get(p.code);
        return pos
            ? [{geography, code: p.code, name: p.name_en, lat: pos[0], lon: pos[1], value: p.value, unit: p.unit}]
            : [];
    });
}

// ---- Colour scale + legend ---------------------------------------------------------
export const CLASS_COLORS = ["#F8E9C7", "#BAE2D1", "#41B6C4", "#2C7FB8", "#253494"];
export const CLASS_LABELS = ["Very Low", "Low", "Medium", "High", "Very high"];

const fmt = (n: number) => n.toFixed(1);

/**
 * The API sends no classification for these maps, so the scale is 5 equal
 * intervals between the min and max of the values currently shown.
 */
export function buildScale(values: number[], unit: string) {
    if (values.length === 0) {
        return {colorFor: () => CLASS_COLORS[0], legend: [] as LegendItem[]};
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = (max - min) / CLASS_COLORS.length;
    const classOf = (v: number) =>
        step === 0 ? 0 : Math.min(CLASS_COLORS.length - 1, Math.floor((v - min) / step));

    const legend: LegendItem[] = CLASS_COLORS.map((color, i) => ({
        label: CLASS_LABELS[i],
        range: `${fmt(min + step * i)} - ${fmt(min + step * (i + 1))} ${unit}`.trim(),
        swatchColor: color,
    }));

    return {colorFor: (v: number) => CLASS_COLORS[classOf(v)], legend};
}

// Governorate boundaries (polygons)

export type GovernorateProps = { key: string; name_en: string; iso: string };
export type GovernorateFeature = Feature<Polygon | MultiPolygon, GovernorateProps>;
export type GovernorateShapes = FeatureCollection<Polygon | MultiPolygon, GovernorateProps>;

const letters = (s: string) =>
    s
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z]/g, "");

/**
* Spellings of each governorate (letters only), mapped to the `key` used in
* public/geo/egypt-governorates.geojson. Add more here if the console warns
* about a governorate that couldn't be matched.
*/
const ALIASES: Record<string, string[]> = {
    alexandria: ["iskandariyah", "aliskandariyah", "iskandariya", "eliskandariya"],
    aswan: ["assuan", "aswan"],
    asyut: ["assiut", "asyout", "assyut"],
    beheira: ["buhayrah", "albuhayrah", "behera", "elbeheira", "bohaira"],
    benisuef: ["banisuwayf", "benisweif", "bani suef", "beniswef"],
    cairo: ["qahirah", "alqahirah", "elqahira", "alqahira"],
    dakahlia: ["daqahliyah", "addaqahliyah", "dakahliya", "eldakahlia"],
    damietta: ["dumyat", "domiat"],
    faiyum: ["fayoum", "fayyum", "alfayyum", "fayum", "elfayoum"],
    gharbia: ["gharbiyah", "algharbiyah", "elgharbia"],
    giza: ["gizeh", "aljizah", "jizah", "elgiza"],
    ismailia: ["ismailiyah", "alismailiyah", "ismailiya", "elismailia"],
    kafrelsheikh: ["kafrashshaykh", "kafrelshaikh", "kafrelshaykh"],
    luxor: ["aluqsur", "uqsur", "alaqsur"],
    matrouh: ["matruh", "marsamatruh", "marsamatrouh"],
    minya: ["alminya", "menia", "elminya"],
    monufia: ["menofia", "minufiyah", "alminufiyah", "monofia", "elmenoufia"],
    newvalley: ["alwadialjadid", "wadielgedid", "wadialjadid", "alwadiatjadid", "elwadielgedid"],
    northsinai: ["shamalsina", "shamalsinaa", "northsinaa"],
    portsaid: ["bursaid", "bursaiid"],
    qalyubia: ["qalyubiyah", "alqalyubiyah", "kalyoubia", "qaliubiya", "elqalyubia", "qalubia"],
    qena: ["qina", "kena"],
    redsea: ["albaharalahmar", "elbaharelahmar", "bahralahmar"],
    sharqia: ["sharkia", "sharqiyah", "ashsharqiyah", "alsharqia", "elsharkia", "sharkiyah"],
    sohag: ["suhaj", "sohaj"],
    southsinai: ["janubsina", "janubsinaa"],
    suez: ["assuways", "suways", "elsuweis", "suweis"],
};

const ALIAS_LOOKUP = new Map<string, string>(
    Object.entries(ALIASES).flatMap(([key, list]) => [
        [key, key] as [string, string],
        ...list.map((a) => [letters(a), key] as [string, string]),
    ])
);

/** Matches a governorate's code and/or English name to a boundary `key`. */
export function governorateKey(...names: (string | null | undefined)[]): string | undefined {
    for (const n of names) {
        if (!n) continue;
        const key = ALIAS_LOOKUP.get(letters(n));
        if (key) return key;
    }
    return undefined;
}

export interface JoinedGovernorates {
    /** Governorates with data AND a boundary: drawn as colored polygons. */
    areas: { feature: GovernorateFeature; point: MapPoint }[];
    /** Boundaries with no data point: drawn as neutral gray. */
    noData: GovernorateFeature[];
    /** Data points with no matching boundary: still drawn as circles. */
    fallback: MapPoint[];
}

export function joinGovernorates(
    points: MapPoint[],
    shapes: GovernorateShapes | undefined
): JoinedGovernorates {
    const govPoints = points.filter((p) => p.geography === "governorate");
    if (!shapes || govPoints.length === 0) return { areas: [], noData: [], fallback: govPoints };

    const byKey = new Map(shapes.features.map((f) => [f.properties.key, f]));
    const used = new Set<string>();
    const areas: JoinedGovernorates["areas"] = [];
    const fallback: MapPoint[] = [];

    for (const point of govPoints) {
        const key = governorateKey(point.code, point.name);
        const feature = key ? byKey.get(key) : undefined;
        if (feature && key) {
            areas.push({ feature, point });
            used.add(key);
        } else {
            fallback.push(point);
        }
    }
    return { areas, noData: shapes.features.filter((f) => !used.has(f.properties.key)), fallback };
}