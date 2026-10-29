import type { Feature, MultiPolygon, Polygon, Position } from "geojson";

/** Generous rectangle around Egypt and its neighbours, in [lng, lat]. */
const WORLD_RING: Position[] = [
    [-10, -5],
    [70, -5],
    [70, 55],
    [-10, 55],
    [-10, -5],
];

/**
 * A polygon covering everything EXCEPT Egypt: a big rectangle whose "holes" are
 * Egypt's outline. Drawn on top of the tiles, it hides neighbouring countries.
 */
export function buildEgyptMask(outline: Feature<Polygon | MultiPolygon>): Feature<Polygon> {
    const parts =
        outline.geometry.type === "Polygon"
            ? [outline.geometry.coordinates]
            : outline.geometry.coordinates;
    const holes = parts.map((polygon) => polygon[0]); // outer ring of each part

    return {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [WORLD_RING, ...holes] },
    };
}