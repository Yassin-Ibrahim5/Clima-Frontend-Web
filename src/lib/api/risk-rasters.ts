import { api, get, post, remove } from "./client";
import type {
  DeleteRiskLayerResponse,
  PublishRiskLayerRequest,
  PublishRiskLayerResponse,
  ReplaceRiskLayerResponse,
  RiskLayerDetailResponse,
  RiskLayersParams,
  RiskLayersResponse,
  RiskUploadInput,
  RiskUploadResponse,
  AvailableSubsectorYearsResponse,
  rootSectorResponse,
  sectorChildrenResponse,
} from "./types";

export const ROOT_SECTORS_QUERY_KEY = ["risk-map", "root-sectors"] as const;

export const getRootSectors = (signal?: AbortSignal) =>
  get<rootSectorResponse>("/sectors/roots", undefined, signal);

export const getSectorChildren = (parentId: number, signal?: AbortSignal) =>
  get<sectorChildrenResponse>(
    `/sectors/${parentId}/children/`,
    undefined,
    signal,
  );
export const getAvailableYearInSubSector = (
  subSectorId: number,
  signal?: AbortSignal,
) =>
  get<AvailableSubsectorYearsResponse>(
    `/years/active/${subSectorId}`,
    undefined,
    signal,
  );

/** Active (published) layers by default. */
export const getRiskLayers = (
  params?: RiskLayersParams,
  signal?: AbortSignal,
) => get<RiskLayersResponse>("/risk-rasters/layers/", params, signal);

export const getRiskLayer = (layerId: number, signal?: AbortSignal) =>
  get<RiskLayerDetailResponse>(
    `/risk-rasters/layer/${layerId}/`,
    undefined,
    signal,
  );

/**
 * PNG preview URL for an <img> or a map image overlay. Built from your own
 * base URL so it works through the Next.js proxy (the API's `preview_url`
 * is an absolute http://localhost:8000 URL).
 */
export const getRiskLayerPreviewUrl = (layerId: number) =>
  `${api.defaults.baseURL}/risk-rasters/layer/${layerId}/preview.png`;

/** Stores the raster without publishing it. */
export const uploadRiskRaster = (input: RiskUploadInput) => {
  const form = new FormData();
  Object.entries(input).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(key, value instanceof File ? value : String(value));
  });
  return post<RiskUploadResponse>("/risk-rasters/upload/", form);
};

/** Staff only. */
export const publishRiskLayer = (
  layerId: number,
  body: PublishRiskLayerRequest = {},
) =>
  post<PublishRiskLayerResponse>(
    `/risk-rasters/layer/${layerId}/publish/`,
    body,
  );

/** Staff only. Deletes the record and the file on disk. */
export const deleteRiskLayer = (layerId: number) =>
  remove<DeleteRiskLayerResponse>(`/risk-rasters/layer/${layerId}/delete/`);

/** Staff only. The layer is unpublished until you publish it again. */
export const replaceRiskLayerFile = (layerId: number, file: File) => {
  const form = new FormData();
  form.append("file", file);
  return post<ReplaceRiskLayerResponse>(
    `/risk-rasters/layer/${layerId}/replace/`,
    form,
  );
};
