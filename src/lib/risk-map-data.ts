import type { FilterConfig } from "@/components/shared-components/FilterSelect";
import type { LegendItem } from "@/components/shared-components/MapLegend";

export interface SectorOption {
  id: string;
  label: string;
  apiId?: number;
  rootApiId?: number;
}

export const SECTORS: SectorOption[] = [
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

// TODO: 'options' are placeholders: will populate from API ({value, label}[])
export const FILTERS: FilterConfig[] = [
  { id: "scenario", label: "Scenario", options: [] },
  { id: "year", label: "Year", options: [] },
];

// TODO: legend items are placeholders: will populate with different values depending on climate metric
export const LEGEND_ITEMS: LegendItem[] = [
  { label: "Very Scarce", range: "0 - 11.7 mm/day", color: "bg-amber-100" },
  { label: "Low", range: "11.7 - 23.4 mm/day", color: "bg-green-200" },
  { label: "Medium", range: "23.4 - 35.1 mm/day", color: "bg-teal-400" },
  { label: "High", range: "35.1 - 46.8 mm/day", color: "bg-cyan-600" },
  { label: "Very Heavy", range: "46.8 - 58.5 mm/day", color: "bg-blue-900" },
];
