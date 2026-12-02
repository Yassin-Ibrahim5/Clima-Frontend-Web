import type { FilterConfig } from "@/components/shared-components/FilterSelect";
import type { LegendItem } from "@/components/shared-components/MapLegend";
import type { RiskLayerSummary } from "@/lib/api";

export interface SectorOption {
  id: string;
  label: string;
  apiId?: number;
  rootApiId?: number;
  ancestors?: { id: string; label: string }[];
}

export type CoastalSea = "mediterranean" | "red-sea";

export function getCoastalSelection(sector: SectorOption | null): {
  isCoastal: boolean;
  sea: CoastalSea | null;
} {
  if (!sector) return { isCoastal: false, sea: null };

  const path = [...(sector.ancestors ?? []), sector];
  const normalizedPath = path.map((item) =>
    `${item.id} ${item.label}`.toLowerCase().replace(/[_-]+/g, " "),
  );
  const isCoastal = normalizedPath.some((item) => item.includes("coastal infrastructure"));
  const hasMediterranean = normalizedPath.some((item) =>
    item.includes("mediterranean sea"),
  );
  const hasRedSea = normalizedPath.some((item) => item.includes("red sea"));

  return {
    isCoastal,
    sea: hasMediterranean ? "mediterranean" : hasRedSea ? "red-sea" : null,
  };
}

export const SECTORS: SectorOption[] = [
  { id: "coastal_infrastructure", label: "Coastal Infrastructure" },
  { id: "tourism", label: "Tourism" },
  { id: "agriculture", label: "Agriculture" },
  { id: "technology", label: "Technology" },
  { id: "healthcare", label: "Healthcare" },
  { id: "education", label: "Education" },
  { id: "finance", label: "Finance" },
  { id: "transportation", label: "Transportation" },
  { id: "energy", label: "Energy" },
  { id: "retail", label: "Retail" },
  { id: "entertainment", label: "Entertainment" },
];

export const SCENARIO_OPTIONS = [
  { label: "no scenario", value: "" },
  { label: "SSP1-2.6 (best)", value: "SSP1-2.6" },
  { label: "SSP2-4.5", value: "SSP2-4.5" },
  { label: "SSP5-8.5 (worst)", value: "SSP5-8.5" },
];

export const FILTERS: FilterConfig[] = [
  { id: "scenario", label: "Scenario", options: SCENARIO_OPTIONS },
  { id: "year", label: "Year", options: [] },
];

export const HISTORICAL_CUTOFF_YEAR = 2024;

const CLASS_COLORS = ["#F8E9C7", "#B9D99A", "#41B6A6", "#168AAD", "#174A7E"];
const DEFAULT_RISK_CLASS_LABELS = [
  "Very Low Risk",
  "Low Risk",
  "Moderate Risk",
  "High Risk",
  "Very High Risk",
];

function getText(band: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = band[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function getNumber(band: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = band[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return undefined;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(
    value,
  );
}

function bandRange(band: Record<string, unknown>) {
  const explicitRange = getText(band, ["range", "range_label", "value_range"]);
  if (explicitRange) return explicitRange;

  const minimum = getNumber(band, [
    "min",
    "minimum",
    "min_value",
    "lower",
    "lower_bound",
    "from",
  ]);
  const maximum = getNumber(band, [
    "max",
    "maximum",
    "max_value",
    "upper",
    "upper_bound",
    "to",
  ]);

  if (minimum !== undefined && maximum !== undefined) {
    return `${formatNumber(minimum)} – ${formatNumber(maximum)}`;
  }
  if (minimum !== undefined) return `≥ ${formatNumber(minimum)}`;
  if (maximum !== undefined) return `≤ ${formatNumber(maximum)}`;
  return "Range unavailable";
}

export function getRiskLayerLegend(layer: RiskLayerSummary): LegendItem[] {
  if (Array.isArray(layer.classification) && layer.classification.length > 0) {
    return layer.classification.map((band, index) => {
      const label = getText(band, [
        "label",
        "name",
        "class_name",
        "class_label",
        "risk_level",
        "risk",
        "level",
        "category",
        "title",
      ]);
      const color = getText(band, [
        "color",
        "color_hex",
        "colour",
        "hex",
        "fill",
        "fill_color",
      ]);

      return {
        label: label ?? DEFAULT_RISK_CLASS_LABELS[index] ?? `Risk class ${index + 1}`,
        range: bandRange(band),
        swatchColor: color ?? CLASS_COLORS[index % CLASS_COLORS.length],
      };
    });
  }

  return [
    {
      label: "Raster value",
      range: `${formatNumber(layer.scaled_min)} – ${formatNumber(layer.scaled_max)}`,
      swatchColor: CLASS_COLORS[2],
    },
  ];
}

export function getRiskLayerLegendTitle(layer: RiskLayerSummary) {
  const details = [layer.year, layer.scenario].filter(Boolean).join(" · ");
  return `${layer.hazard_name_en || layer.hazard_code} Risk Legend${details ? ` · ${details}` : ""}`;
}
