import type {
    GeographyType,
    ListResponse,
    PaginatedResponse,
    TemporalResolution,
    VariableRef,
    YearRange,
} from "./common";

export type ExportDataset = "historical" | "protected_area_historical" | "future";
export type ExportFormat = "csv" | "xlsx" | "netcdf";

/** Common filter params shared by every export endpoint. */
export interface ExportParams {
    /** Default "historical". */
    dataset?: ExportDataset;
    variable?: string;
    /** Governorate/area code. "all" or "all_egypt" for everything. */
    geography_code?: string;
    /** Future only. Default "governorate". */
    geography_type?: GeographyType;
    source?: string;
    /** Future only. */
    scenario_family?: string;
    scenario?: string;
    model_name?: string;
    temporal_resolution?: TemporalResolution;
    year?: number;
    year_from?: number;
    year_to?: number;
    month?: number;
    /** Future only. */
    day?: number;
    /** Future only. */
    hour?: number;
    /**
     * Max rows. Preview: default 24 / max 100. Data: default 500 / max 5 000.
     * CSV: 250 000 / 1 000 000. XLSX: 50 000 / 200 000. NetCDF: 100 000 / 200 000.
     */
    limit?: number;
    /** `/export/data/` only. */
    offset?: number;
}

export interface ExportHealth {
    status: string;
    database: { engine: string; name: string };
    counts: {
        governorate: number;
        protected_area: number;
        variable: number;
        historical: number;
        protected_area_historical: number;
        future: number;
        risk_layer: number;
    };
    /** e.g. ["json", "csv", "xlsx", "netcdf", "geotiff"] */
    formats: string[];
}

export interface ExportGeographyRef {
    code: string;
    name_ar: string;
    name_en: string;
    name_fr?: string;
}

export interface ExportReference {
    datasets: ExportDataset[];
    variables: (VariableRef & { name_fr?: string })[];
    governorates: ExportGeographyRef[];
    protected_areas: ExportGeographyRef[];
    future: {
        scenario_families: string[];
        scenarios: string[];
        temporal_resolutions: string[];
        models: string[];
    };
    year_ranges: {
        historical: YearRange;
        protected_area_historical: YearRange;
        future: YearRange;
    };
}

/** Unified row used by preview / data / downloads (appendix). */
export interface ExportRow {
    geography_type: GeographyType;
    geography_code: string;
    geography_name_ar: string;
    geography_name_en: string;
    variable: string;
    variable_name_ar: string;
    variable_name_en: string;
    year: number;
    month: number;
    day: number | null;
    hour: number | null;
    scenario_family: string | null;
    /** "historical" for historical datasets. */
    scenario: string;
    model_name: string | null;
    temporal_resolution: string;
    value: number;
    unit: string;
    source: string;
    data_quality: string;
}

export interface ExportPreview {
    dataset: ExportDataset;
    filters: Record<string, string | number>;
    summary: {
        records: number;
        average: number;
        minimum: number;
        maximum: number;
    };
    limit: number;
    results: ExportRow[];
}

export interface ExportData extends PaginatedResponse<ExportRow> {
    dataset: ExportDataset;
    filters: Record<string, string | number>;
}

// ---- 10.8 Risk layers (export center) ---------------------------------------

export interface ExportRiskLayersParams {
    sector_code?: string;
    subsector_code?: string;
    hazard_code?: string;
    scenario?: string;
    year?: number;
    /** Default 500, max 2 000. */
    limit?: number;
}

export interface ExportRiskLayer {
    id: number;
    sector_code: string;
    sector_name_ar: string;
    sector_name_en: string;
    subsector_code: string;
    subsector_name_ar: string;
    subsector_name_en: string;
    hazard_code: string;
    hazard_name_ar: string;
    hazard_name_en: string;
    year: number;
    scenario: string;
    temporal_resolution: string;
    source_file_name: string;
    crs: string;
    scaled_min: number;
    scaled_max: number;
    scaled_mean: number;
}

export type ExportRiskLayersResponse = ListResponse<ExportRiskLayer>;
