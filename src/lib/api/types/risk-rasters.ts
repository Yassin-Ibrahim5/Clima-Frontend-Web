/**
 * `classification_json` is shown as `[...]` in the docs (5 risk bands).
 * Tighten this once you've seen a real response.
 */
export type RiskClassificationBand = Record<string, unknown>;

/** [west, south, east, north] */
export type RiskBounds = [number, number, number, number];

import type { MultiPolygon, Polygon } from "geojson";

interface RiskLayerNames {
  id: number;
  sector_code: string;
  sector_name_ar: string;
  sector_name_en: string;
  sector_name_fr?: string;
  subsector_code: string;
  subsector_name_ar: string;
  subsector_name_en: string;
  hazard_code: string | null;
  hazard_name_ar: string | null;
  hazard_name_en: string | null;
  year: number;
  scenario: string;
  /** e.g. "annual" | "monthly" */
  temporal_resolution: string;
}

// ---- 9.1 List --------------------------------------------------------------

export interface RiskLayersParams {
  sector_id?: number;
  subsector_id?: number;
  /** `sector_code` */
  sector?: string;
  /** `subsector_code` */
  subsector?: string;
  /** `hazard_code` */
  hazard?: string;
  scenario?: string;
  year?: number;
  /** Include unpublished layers (staff). */
  include_inactive?: boolean;
  /** Default 100, max 500. */
  limit?: number;
}

export interface RiskLayerSummary extends RiskLayerNames {
  is_active: boolean;
  raster_file_exists?: boolean;
  scaled_min: number;
  scaled_max: number;
  classification: RiskClassificationBand[];
  /** Absolute URL (http://localhost:8000/...). */
  preview_url: string;
  crs: string;
  bounds: RiskBounds;
  /** Leaflet order: [[south, west], [north, east]]. */
  leaflet_bounds: [[number, number], [number, number]] | null;
  metadata?: Record<string, unknown>;
}

export interface RiskLayersResponse {
  ok: boolean;
  count: number;
  layers: RiskLayerSummary[];
}

// ---- 9.2 Detail ------------------------------------------------------------

export interface RiskLayerDetail extends RiskLayerNames {
  is_active: boolean;
  crs: string;
  dtype: string;
  width: number;
  height: number;
  pixel_size_x: number;
  pixel_size_y: number;
  nodata_value: number;
  raw_min: number;
  raw_max: number;
  scaled_min: number;
  scaled_max: number;
  scaled_mean: number;
  bounds_json: RiskBounds;
  classification_json: RiskClassificationBand[];
  preview_url: string;
  source_file_name: string;
  value_scale: number;
}

export interface RiskLayerDetailResponse {
  ok: true;
  layer: RiskLayerDetail;
}

// ---- 9.4 Upload (multipart/form-data) ---------------------------------------

export interface RiskUploadInput {
  /** `.tif` or `.tiff` */
  file: File;
  sector_id: number;
  subsector_id: number;
  sector: string;
  sector_name_ar: string;
  sector_name_en: string;
  subsector: string;
  subsector_name_ar: string;
  subsector_name_en: string;
  year: number;
  scenario: string;
  temporal_resolution: string;
  /** Multiplied into raw pixel values (default 1.0). */
  scale_factor?: number;
}

export interface RiskUploadResponse {
  ok: boolean;
  message: string;
  phase?: number;
  /** e.g. "pending_approval" or "published" */
  status: "pending_approval" | "published" | "stored_not_published";
  created?: boolean;
  layer_id?: number;
  upload_id?: number;
  sector: string;
  sector_name_ar: string;
  subsector: string;
  subsector_name_ar: string;
  year: number;
  scenario: string;
  source_file_name: string;
  crs: string;
  dtype: string;
  width: number;
  height: number;
  raw_min: number;
  raw_max: number;
  scaled_min: number;
  scaled_max: number;
  scaled_mean: number;
  scaled_std: number;
  classification: RiskClassificationBand[];
  is_active: boolean;
  /** Empty string until published. */
  preview_url?: string;
}

// ---- 9.5–9.7 Admin actions (staff / superuser) ------------------------------

export interface PublishRiskLayerRequest {
  /** Default true. `false` unpublishes. */
  publish?: boolean;
}

export interface PublishRiskLayerResponse {
  ok: boolean;
  message: string;
  layer_id: number;
  is_active: boolean;
  raster_file_exists: boolean;
  resolved_path: string;
}

export interface DeleteRiskLayerResponse {
  ok: boolean;
  message: string;
  deleted_id: number;
}

export interface ReplaceRiskLayerResponse {
  ok: boolean;
  message: string;
  layer_id: number;
  raster_file_exists: boolean;
}
export interface sector {
  id: number;
  code: string;
  name_en: string;
  name_ar: string;
  name_fr: string;
  level: number;
  sort_order: number;
  is_active: boolean;
  parent: number | null;
}
export interface rootSectorResponse {
  count: number;
  sectors: sector[];
}
export interface sectorChildrenResponse {
  sector: sector;
  count: number;
  children: sector[];
}

export interface AvailableSubsectorYearsResponse {
  ok: boolean;
  years: number[];
}

export interface AvailableRiskScenariosResponse {
  ok: boolean;
  year: number;
  scenarios: string[];
}
export interface RiskClassDistribution {
  min: number;
  max: number;
  class: number;
  color: string;
  count: number;
  percent: number;
  label_ar: string;
  label_en: string;
}

export interface RiskGovernorateSummary {
  governorate_code: string;
  governorate_name_en: string;
  governorate_name_ar: string;
  pixel_count: number;
  min_value: number | null;
  max_value: number | null;
  mean_value: number | null;
  median_value: number | null;
  std_value: number | null;
  risk_class: number | null;
  risk_label_en: string;
  risk_label_ar: string;
  risk_color: string;
  class_distribution: RiskClassDistribution[];
}

export interface RiskGovernorateSummariesResponse {
  layer_id: number;
  count: number;
  cached: boolean;
  results: RiskGovernorateSummary[];
}

export interface RiskComparisonResponse {
  layers: Array<{
    layer_id: number;
    statistics: {
      valid_pixel_count: number;
      minimum: number;
      maximum: number;
      mean: number;
      standard_deviation: number;
      class_distribution: Array<RiskClassDistribution>;
      governorates: Array<{code: string; name_en: string; name_ar: string; mean: number | null; valid_pixel_count: number}>;
    };
  }>;
  mean_difference: number;
  mean_percentage_change: number | null;
  same_risk_metric: boolean;
  common_grid: {crs: string; width: number; height: number; pixel_size_x: number; pixel_size_y: number; bounds: [number, number, number, number]; resampling: [string, string]};
}

export interface RiskMarkazSummary {
  markaz_code: string;
  markaz_name_en: string;
  markaz_name_ar: string;
  governorate_code: string;
  pixel_count: number;
  mean_value: number | null;
  risk_class: number | null;
  risk_label_en: string;
  risk_label_ar: string;
  risk_color: string;
}

export interface RiskMarkazSummariesResponse {
  layer_id: number;
  governorate_code: string;
  count: number;
  cached: boolean;
  results: RiskMarkazSummary[];
}

export interface GovernorateRiskProfileResponse {
  ok: true;
  governorate: {
    code: string;
    name_en: string;
    name_ar: string;
    name_fr: string;
    geometry: Polygon | MultiPolygon;
    bounds: RiskBounds;
  };
  year: number;
  count: number;
  unavailable_layer_count: number;
  risks: GovernorateProfileRisk[];
}

export interface GovernorateProfileRisk {
  layer: RiskLayerSummary & { geotiff_url: string | null };
  summary: RiskGovernorateSummary;
  markaz_summaries: RiskMarkazSummary[];
}
