import type { Feature, LineString, MultiLineString, Position } from "geojson";
import { EGYPT_OUTLINE } from "@/lib/geo/egypt-outline";

const outlineParts =
    EGYPT_OUTLINE.geometry.type === "Polygon"
        ? [EGYPT_OUTLINE.geometry.coordinates]
        : EGYPT_OUTLINE.geometry.coordinates;
const outlineRing = outlineParts[0]?.[0];

if (!outlineRing) {
    throw new Error("Egypt outline is missing its exterior boundary.");
}

function boundarySegment(start: Position, end: Position): Position[] {
    const matches = (point: Position, target: Position) =>
        point[0] === target[0] && point[1] === target[1];
    const startIndex = outlineRing.findIndex((point) => matches(point, start));
    const endIndex = outlineRing.findIndex((point) => matches(point, end));

    if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) {
        throw new Error("Egypt outline is missing a land-border segment endpoint.");
    }

    return outlineRing.slice(startIndex, endIndex + 1);
}

/** Egypt's Libya border, following the detailed western outline. */
export const EGYPT_LIBYA_BORDER: Feature<LineString> = {
    type: "Feature",
    properties: { name: "Egypt-Libya border" },
    geometry: {
        type: "LineString",
        coordinates: boundarySegment([24.981, 21.995], [24.981, 29.181]),
    },
};

/** Egypt's remaining land borders; the Mediterranean and Red Sea shorelines are omitted. */
export const EGYPT_LAND_BORDER: Feature<MultiLineString> = {
    type: "Feature",
    properties: { name: "Egypt land borders" },
    geometry: {
        type: "MultiLineString",
        coordinates: [
            boundarySegment([34.2, 31.314], [34.887, 29.49]),
            boundarySegment([36.884, 21.996], [24.981, 21.995]),
        ],
    },
};
