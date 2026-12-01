export interface UploadNetcdfResponse {
    status: "success";
    /** Server-side name (with a hash) — pass this to `importNetcdf`. */
    filename: string;
    original_filename: string;
    variables: string[];
    dimensions: Record<string, number>;
    coordinates: string[];
}

/** At least one of `filename`, `filenames` or `all: true` is required. */
export type ImportNetcdfTarget =
    | { filename: string }
    | { filenames: string[] }
    | { all: true };

export type NetcdfAggregation = "mean" | "sum";

export interface ImportNetcdfOptions {
    /** Simulate without writing to the DB; returns a plan. Default false. */
    dry_run?: boolean;
    /** Auto-detected from scenario/year when omitted. */
    target?: "historical" | "future";
    /** Omit to detect from the time axis: hourly for future subdaily, daily for future daily, monthly otherwise. */
    resolution?: "monthly" | "daily" | "hourly";
    /** Filter by `ClimateVariable.code`. */
    variables?: string[];
    /** File variable name → DB code, e.g. { t2m: "TMP" }. */
    variable_map?: Record<string, string>;
    agg?: NetcdfAggregation | Record<string, NetcdfAggregation>;
    /** Default true. */
    replace?: boolean;
    /** Default true. */
    auto_create_variables?: boolean;
    max_distance_deg?: number;
    /** Default false. */
    delete_after?: boolean;
    source?: string;
    /** Historical only. Default "imported". */
    data_mode?: string;
    // Future only
    scenario?: string;
    scenario_family?: string;
    model_name?: string;
    ensemble_member?: string;
    /** Default "nearest-grid". */
    method?: string;
    /** Default "raw". */
    data_quality?: string;
    /** Include every planned observation in a dry-run response for row review. */
    include_rows?: boolean;
    /** User-reviewed observation rows to save instead of regenerating from the file. */
    rows?: ImportNetcdfDraftRow[];
    /** Compact edits applied to generated preview row IDs. */
    row_edits?: ImportNetcdfRowEdit[];
    /** Generated preview row IDs excluded from import. */
    deleted_row_ids?: number[];
}

export type ImportNetcdfDraftRow = Record<string, string | number | null>;
export interface ImportNetcdfRowEdit {
    id: number;
    variable: string;
    changes: Partial<Record<"year" | "month" | "day" | "hour" | "value", number | null>>;
}

export type ImportNetcdfRequest = ImportNetcdfTarget & ImportNetcdfOptions;

export interface ImportNetcdfVariableResult {
    file_var: string;
    code: string;
    file_unit: string;
    db_unit: string;
    agg: string;
    created: boolean;
}

export interface ImportNetcdfFileResult {
    filename: string;
    status: "success" | "partial" | "dry_run" | "pending_approval" | "error";
    error?: string;
    target: "historical" | "future";
    resolution: string;
    time_kind: string;
    calendar: string;
    years: number[];
    governorates_used: number;
    governorates_skipped_outside_grid: string[];
    variables: ImportNetcdfVariableResult[];
    unmatched_file_variables: string[];
    metadata_used: {
        scenario: string | null;
        model_name: string | null;
        ensemble_member: string;
        source: string;
        data_mode: string;
    };
    warnings: string[];
    rows_processed: number;
    preview_rows?: ImportNetcdfDraftRow[];
    preview_row_count?: number;
    incomplete_periods_dropped: number;
    /** Shape not documented. */
    governorates_without_data: Record<string, unknown>;
}

export interface ImportNetcdfResponse {
    status: "success" | "partial" | "dry_run" | "error";
    files: number;
    rows_processed: number;
    results: ImportNetcdfFileResult[];
}
