import type { FeatureCollection, LineString, MultiLineString, Point } from "geojson";

export interface FloodStructureProperties {
  id: number;
  name: string;
  structureType: string | null;
  dikeNo: number | null;
  z: number | null;
  lengthM: number | null;
  u2023R50: number | null;
  u2050R50: number | null;
  u2075R50: number | null;
  u2100AR5: number | null;
  u2100BR5: number | null;
  usdPerKmFor: number | null;
  risk2023R500: string | null;
  risk2050R500: string | null;
  risk2075R500: string | null;
  risk2100AR50: string | null;
  risk2100BR50: string | null;
  photoUrl: string | null;
  sourceAttributes: Record<string, string | number | null>;
  sourceGeometry: LineString | MultiLineString;
}

export type FloodStructureCollection = FeatureCollection<Point, FloodStructureProperties>;
