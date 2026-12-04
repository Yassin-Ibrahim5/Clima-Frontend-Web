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
  AvailableRiskScenariosResponse,
  RiskGovernorateSummariesResponse,
  RiskMarkazSummariesResponse,
  RiskComparisonResponse,
  GovernorateRiskProfileResponse,
  rootSectorResponse,
  sectorChildrenResponse,
} from "./types";

export const getGovernorateRiskYears = (governorate: string, signal?: AbortSignal, sectorId?: number) =>
  get<AvailableSubsectorYearsResponse>(
    "/profiles/governorate-risk/years/",
    { governorate, ...(sectorId === undefined ? {} : {sector_id: sectorId}) },
    signal,
  );

export const getGovernorateRiskProfile = (governorate: string, year: number, signal?: AbortSignal, sectorId?: number) =>
  get<GovernorateRiskProfileResponse>(
    "/profiles/governorate-risk/",
    { governorate, year, ...(sectorId === undefined ? {} : {sector_id: sectorId}) },
    signal,
  );

export const compareRiskLayers = (layerIds: [number, number], signal?: AbortSignal) =>
  api.post<RiskComparisonResponse>("/risk-rasters/compare/", {layer_ids: layerIds}, {signal}).then((response) => response.data);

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

export interface AvailableRiskScenariosParams {
  sector_id: number;
  subsector_id: number;
  year: number;
}

export const getAvailableRiskScenarios = (
  params: AvailableRiskScenariosParams,
  signal?: AbortSignal,
) =>
  get<AvailableRiskScenariosResponse>(
    "/risk-rasters/scenarios/",
    params,
    signal,
  );

function parseRiskLayersResponse(body: string): RiskLayersResponse {
  let normalizedNonFiniteNumbers = false;
  const json = body.replace(
    /"(?:\\.|[^"\\])*"|(?<![\w$.])(?:-Infinity|Infinity|NaN)(?![\w$])/g,
    (token) => {
      if (token.startsWith('"')) return token;
      normalizedNonFiniteNumbers = true;
      return "null";
    },
  );

  if (normalizedNonFiniteNumbers) {
    console.warn(
      "Risk layers API returned non-standard numeric values; treating them as null.",
    );
  }

  const response: unknown = JSON.parse(json);
  if (
    typeof response !== "object" ||
    response === null ||
    !("layers" in response) ||
    !Array.isArray(response.layers)
  ) {
    throw new Error("Risk layers API returned an invalid response.");
  }

  return response as RiskLayersResponse;
}

/** Active (published) layers by default. */
export const getRiskLayers = (
  params?: RiskLayersParams,
  signal?: AbortSignal,
) =>
  api
    .get<string>("/risk-rasters/layers/", {
      params,
      signal,
      responseType: "text",
    })
    .then((response) => parseRiskLayersResponse(response.data));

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
export const getRiskLayerPreviewUrl = (
  layerId: number,
  range?: {min: number; max: number},
  options?: {pixelDetail?: boolean},
) => {
  const params = new URLSearchParams();
  if (range) {
    params.set("vmin", String(range.min));
    params.set("vmax", String(range.max));
  }
  if (options?.pixelDetail) params.set("pixel_detail", "true");
  const query = params.size ? `?${params.toString()}` : "";
  return `${api.defaults.baseURL}/risk-rasters/layer/${layerId}/preview.png${query}`;
};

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

export const getRiskGovernorateSummaries = (
  layerId: number,
  signal?: AbortSignal,
) =>
  get<RiskGovernorateSummariesResponse>(
    `/risk-rasters/layer/${layerId}/governorate-summaries/`,
    undefined,
    signal,
  );

export const getRiskMarkazSummaries = (
  layerId: number,
  governorate: string,
  signal?: AbortSignal,
) =>
  get<RiskMarkazSummariesResponse>(
    `/risk-rasters/layer/${layerId}/markaz-summaries/`,
    { governorate },
    signal,
  );
