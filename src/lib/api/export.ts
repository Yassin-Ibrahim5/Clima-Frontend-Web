import {get} from "./client";
import {downloadFile} from "./download";
import type {
    ExportData,
    ExportFormat,
    ExportHealth,
    ExportParams,
    ExportPreview,
    ExportReference,
    ExportRiskLayersParams,
    ExportRiskLayersResponse,
} from "./types";

const EXTENSIONS: Record<ExportFormat, string> = {
    csv: "csv",
    xlsx: "xlsx",
    netcdf: "nc",
};

export const getExportHealth = (signal?: AbortSignal) =>
    get<ExportHealth>("/export/health/", undefined, signal);

/** Dropdown data for the export form (cached 10 min server-side). */
export const getExportReference = (signal?: AbortSignal) =>
    get<ExportReference>("/export/reference/", undefined, signal);

/** First rows + summary. `limit` default 24, max 100. */
export const getExportPreview = (params?: ExportParams, signal?: AbortSignal) =>
    get<ExportPreview>("/export/preview/", params, signal);

/** Paginated rows. Advance `offset` by `limit` until `offset >= count`. */
export const getExportData = (params?: ExportParams, signal?: AbortSignal) =>
    get<ExportData>("/export/data/", params, signal);

/** Rate limit: 20 downloads per minute. */
export const downloadExport = (format: ExportFormat, params?: ExportParams) =>
    downloadFile(
        `/export/download/${format}/`,
        params,
        `ecip_export.${EXTENSIONS[format]}`
    );

export const getExportRiskLayers = (
    params?: ExportRiskLayersParams,
    signal?: AbortSignal
) => get<ExportRiskLayersResponse>("/export/risk-layers/", params, signal);

/** Downloads the GeoTIFF. Rate limit: 20 per minute. */
export const downloadRiskLayerTiff = (layerId: number) =>
    downloadFile(
        `/export/risk-layers/${layerId}/download/`,
        undefined,
        `risk-layer-${layerId}.tif`
    );
