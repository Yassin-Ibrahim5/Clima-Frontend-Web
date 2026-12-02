import type { FeatureCollection, LineString, MultiLineString, Point } from "geojson";

export interface CoastalStructureProperties {
  id: number;
  name: string;
  structureType: string | null;
  lengthM: number | null;
  risk2025: string | null;
  risk2050: string | null;
  risk2075: string | null;
  risk2100A: string | null;
  risk2100B: string | null;
  costUsd2025: number | null;
  costUsd2050: number | null;
  costUsd2075: number | null;
  costUsd2100A: number | null;
  costUsd2100B: number | null;
  photoUrl: string | null;
  sourceAttributes: Record<string, string | number | null>;
  sourceGeometry: LineString | MultiLineString;
}

export type CoastalStructureCollection = FeatureCollection<Point, CoastalStructureProperties>;
