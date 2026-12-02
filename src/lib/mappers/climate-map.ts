import {Feature, FeatureCollection, MultiPolygon, Polygon} from "geojson";
import type {
    ExportParams,
    FutureClimateMapParams,
    ClimateMapCascadeResponse,
    FutureHeatDaysParams,
    FutureScenario,
    GeographyType,
    MonthParam,
    TemporalResolution
} from "@/lib/api";

import type {FilterConfig, FilterOption} from "@/components/shared-components/FilterSelect";
import type {LegendItem} from "@/components/shared-components/MapLegend";
import type {Basemap} from "@/lib/geo/basemaps";

export type {Basemap} from "@/lib/geo/basemaps";

// Types
export type DataType = "historical" | "future" | "heat";
export type MapLayer = Basemap | "governorates" | "protected";


// Keys match the FilterConfig ids, so `values[f.id]` works in FilterBar
export type MapFilters = {
    dataType: "historical" | "future";
    year: string;
    month: string;
    climateMetric: string;
    scenarioFamily: string;
    scenario: string;
    modelName: string;
    ensembleMember: string;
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
    modelName?: string;
    ensembleMember?: string;
    resolution: TemporalResolution;
    day?: number;
    hour?: number;
    geographyCode?: string;
}

// Fields shared by the 3 map endpoints. lat/lon are missing on future data
export interface RawPoint {
    code: string;
    name_en: string;
    name_ar?: string;
    name_fr?: string;
    value: number;
    unit: string;
    geography_type?: GeographyType;
    lat?: number | null;
    lon?: number | null;
    colors?: string[];
}

export interface MapPoint {
    geography: GeographyType;
    code: string;
    name: string;
    lat: number;
    lon: number;
    value: number;
    unit: string;
    colors?: string[];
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
]

export const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
export const MONTH_OPTIONS: FilterOption[] = MONTH_NAMES.map((label, index) => ({
    value: String(index + 1),
    label,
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

// Filter state
export function defaultFilters(): MapFilters {
    return {
        dataType: "historical",
        year: "",
        month: "",
        climateMetric: "",
        scenarioFamily: "",
        scenario: "",
        modelName: "",
        ensembleMember: "",
        temporalResolution: "",
        day: "",
        hour: "",
    };
}

export function applyFilterChange(
    prev: MapFilters,
    id: string,
    value: string
): MapFilters {
    const next = {...prev, [id]: value} as MapFilters;

    const reset = (fields: (keyof MapFilters)[]) => fields.forEach((field) => { next[field] = "" as never; });
    const downstream: Record<string, (keyof MapFilters)[]> = {
        climateMetric: ["scenarioFamily", "scenario", "modelName", "ensembleMember", "temporalResolution", "year", "month", "day", "hour"],
        scenarioFamily: ["scenario", "modelName", "ensembleMember", "temporalResolution", "year", "month", "day", "hour"],
        scenario: ["modelName", "ensembleMember", "temporalResolution", "year", "month", "day", "hour"],
        modelName: ["ensembleMember", "temporalResolution", "year", "month", "day", "hour"],
        ensembleMember: ["temporalResolution", "year", "month", "day", "hour"],
        temporalResolution: ["year", "month", "day", "hour"],
        year: ["month", "day", "hour"],
        month: ["day", "hour"],
        day: ["hour"],
    };

    if (id === "dataType") {
        reset(["climateMetric", "scenarioFamily", "scenario", "modelName", "ensembleMember", "temporalResolution", "year", "month", "day", "hour"]);
    } else if (downstream[id]) {
        reset(downstream[id]);
    }
    return next;
}

export function buildFilterConfigs(
    f: MapFilters,
    cascade?: ClimateMapCascadeResponse,
    locale: "en" | "ar" | "fr" = "en",
): FilterConfig[] {
    const values = cascade?.options;
    const strings = (items?: string[]) => (items ?? []).map((item) => ({
        value: item,
        label: capitalize(item.replaceAll("_", " ")),
    }));
    const numbers = (items?: number[], months = false) => (items ?? []).map((item) => ({
        value: String(item),
        label: months ? MONTH_NAMES[item - 1] ?? String(item) : String(item),
    }));
    const variableOptions = (values?.variables ?? []).map((variable) => ({
        value: variable.code,
        label: locale === "ar" ? variable.name_ar : locale === "fr" ? variable.name_fr : variable.name_en,
    }));
    const scenarioFamilies = strings(values?.scenario_families);
    const modelValues = values?.models ?? [];
    const memberValues = values?.ensemble_members ?? [];
    const modelOptions = modelValues.length > 1
        ? [{value: "all", label: "All models (mean)"}, ...strings(modelValues)]
        : strings(modelValues);
    const memberOptions = memberValues.length > 1
        ? [{value: "all", label: "All members (mean)"}, ...strings(memberValues)]
        : strings(memberValues);
    const resolutions = values?.temporal_resolutions ?? [];

    const filters: FilterConfig[] = [{id: "dataType", label: "Data Type", options: DATA_TYPE_OPTIONS}];
    if (variableOptions.length > 1) {
        filters.push({id: "climateMetric", label: "Climate Metric", options: variableOptions, disabled: !variableOptions.length});
    }
    if (f.dataType === "historical") {
        if ((values?.years.length ?? 0) > 1) filters.push({id: "year", label: "Year", options: numbers(values?.years)});
        if ((values?.months.length ?? 0) > 1) filters.push({id: "month", label: "Month", options: numbers(values?.months, true)});
        return filters;
    }
    if (scenarioFamilies.length > 1) {
        filters.push({id: "scenarioFamily", label: "Scenario Family", options: scenarioFamilies});
    }
    if ((values?.scenarios.length ?? 0) > 1) filters.push({id: "scenario", label: "Scenario", options: strings(values?.scenarios)});
    if (modelOptions.length > 1) filters.push({id: "modelName", label: "Climate Model", options: modelOptions});
    if (memberOptions.length > 1) filters.push({id: "ensembleMember", label: "Ensemble Member", options: memberOptions});
    if (resolutions.length > 1) {
        filters.push({id: "temporalResolution", label: "Temporal Resolution", options: strings(resolutions)});
    }
    if ((values?.years.length ?? 0) > 1) filters.push({id: "year", label: "Year", options: numbers(values?.years)});
    if ((values?.months.length ?? 0) > 1) filters.push({id: "month", label: "Month", options: numbers(values?.months, true)});
    if (["daily", "hourly"].includes(f.temporalResolution) && (values?.days.length ?? 0) > 1) {
        filters.push({id: "day", label: "Day", options: numbers(values?.days)});
    }
    if (f.temporalResolution === "hourly" && (values?.hours.length ?? 0) > 1) {
        filters.push({id: "hour", label: "Hour", options: numbers(values?.hours)});
    }
    return filters;
}

// Form to Request
export function toMapQuery(f: MapFilters, cascade?: ClimateMapCascadeResponse): MapQuery {
    const selected = cascade?.selected;
    return {
        dataType: f.dataType,
        geography: "governorate",
        variable: f.climateMetric || selected?.variable || "",
        year: Number(f.year || selected?.year || 0),
        month: Number(f.month || selected?.month || 0),
        scenario: f.scenario || selected?.scenario || "",
        scenarioFamily: f.scenarioFamily || selected?.scenario_family,
        modelName: f.modelName && f.modelName !== "all" ? f.modelName : undefined,
        ensembleMember: f.ensembleMember && f.ensembleMember !== "all" ? f.ensembleMember : undefined,
        resolution: (f.temporalResolution || selected?.temporal_resolution || "daily") as TemporalResolution,
        day: f.day ? Number(f.day) : selected?.day,
        hour: f.hour ? Number(f.hour) : selected?.hour,
    };
}

export function toCascadeParams(f: MapFilters) {
    return {
        data_type: f.dataType,
        variable: f.climateMetric || undefined,
        scenario: f.scenario || undefined,
        scenario_family: f.scenarioFamily || undefined,
        model_name: f.modelName && f.modelName !== "all" ? f.modelName : undefined,
        ensemble_member: f.ensembleMember && f.ensembleMember !== "all" ? f.ensembleMember : undefined,
        temporal_resolution: f.dataType === "future" && f.temporalResolution ? f.temporalResolution as TemporalResolution : undefined,
        year: f.year ? Number(f.year) : undefined,
        month: f.month ? Number(f.month) : undefined,
        day: f.day ? Number(f.day) : undefined,
        hour: f.hour ? Number(f.hour) : undefined,
    };
}

export function hasCompleteCascadeSelection(f: MapFilters, cascade?: ClimateMapCascadeResponse): boolean {
    if (!cascade) return false;
    const selected = cascade.selected;
    const oneOf = (value: string, actual: string | number | undefined, options: (string | number)[]) => {
        if (value) return String(actual ?? "") === value;
        return options.length === 1 && String(actual ?? "") === String(options[0]);
    };
    if (!oneOf(f.climateMetric, selected.variable, cascade.options.variables.map((item) => item.code))) return false;
    if (!oneOf(f.year, selected.year, cascade.options.years)) return false;
    if (!oneOf(f.month, selected.month, cascade.options.months)) return false;
    if (f.dataType === "historical") return true;

    if (cascade.options.scenario_families.length > 1 && !f.scenarioFamily) return false;
    if (f.scenarioFamily && selected.scenario_family !== f.scenarioFamily) return false;
    if (!oneOf(f.scenario, selected.scenario, cascade.options.scenarios)) return false;
    if (f.modelName && f.modelName !== "all" && selected.model_name !== f.modelName) return false;
    if (f.ensembleMember && f.ensembleMember !== "all" && selected.ensemble_member !== f.ensembleMember) return false;

    if (!oneOf(f.temporalResolution, selected.temporal_resolution, cascade.options.temporal_resolutions)) return false;
    const resolution = f.temporalResolution || selected.temporal_resolution || "";
    if (["daily", "hourly"].includes(resolution)) {
        if (!oneOf(f.day, selected.day, cascade.options.days)) return false;
    }
    if (resolution === "hourly" && !oneOf(f.hour, selected.hour, cascade.options.hours)) return false;
    return true;
}

export const toHistoricalMapParams = (q: MapQuery) => ({
    variable: q.variable,
    year: q.year,
    month: typeof q.month === "number" ? q.month : 1,
});

export function toFutureMapParams(q: MapQuery): FutureClimateMapParams {
    return {
        variable: q.variable,
        geography_type: q.geography,
        scenario_family: q.scenarioFamily,
        scenario: q.scenario,
        model_name: q.modelName,
        ensemble_member: q.ensembleMember,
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
        variable: q.variable,
        geography_type: q.geography,
        scenario_family: q.scenarioFamily,
        scenario: q.scenario,
        model_name: q.modelName,
        ensemble_member: q.ensembleMember,
        year: q.year,
        month: typeof q.month === "number" ? q.month : Number(q.month),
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
    coords: Map<string, [number, number]> | CoordsLookup,
    geography: GeographyType,
    locale: "en" | "ar" | "fr" = "en",
): MapPoint[] {
    if (!raw) return [];
    return raw.flatMap((p) => {
        const pointGeography = p.geography_type ?? geography;
        const pointCoords = coords instanceof Map ? coords : coords[pointGeography];
        const lat = toNumber(p.lat);
        const lon = toNumber(p.lon);
        const pos: [number, number] | undefined =
            lat != null && lon != null ? [lat, lon] : pointCoords.get(p.code);
        return pos
            ? [{geography: pointGeography, code: p.code, name: locale === "ar" ? p.name_ar ?? p.name_en : locale === "fr" ? p.name_fr ?? p.name_en : p.name_en, lat: pos[0], lon: pos[1], value: p.value, unit: p.unit, colors: p.colors}]
            : [];
    });
}

// ---- Colour scale + legend ---------------------------------------------------------
// Fallback ramp from blue-green to orange-red when the API provides no metric palette.
export const CLASS_COLORS = ["#0D9488", "#2DD4BF", "#FACC15", "#F97316", "#DC2626"];
export const CLASS_LABELS = ["Very Low", "Low", "Medium", "High", "Very high"];

const fmt = (n: number) => n.toFixed(1);

/**
 * The API sends no classification for these maps, so the scale is 5 equal
 * intervals between the min and max of the values currently shown.
 */
export function buildScale(values: number[], unit: string, colors?: string[]) {
    const palette = Array.isArray(colors) && colors.length > 0 ? colors : CLASS_COLORS;
    if (values.length === 0) {
        return {colorFor: () => palette[0], legend: [] as LegendItem[]};
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = (max - min) / palette.length;
    const classOf = (v: number) =>
        step === 0 ? 0 : Math.min(palette.length - 1, Math.floor((v - min) / step));

    const legend: LegendItem[] = palette.map((color, i) => ({
        label: CLASS_LABELS[i] ?? `Class ${i + 1}`,
        range: `${fmt(min + step * i)} - ${fmt(min + step * (i + 1))} ${unit}`.trim(),
        swatchColor: color,
    }));

    return {colorFor: (v: number) => palette[classOf(v)], legend};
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
