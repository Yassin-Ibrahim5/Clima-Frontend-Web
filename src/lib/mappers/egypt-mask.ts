import type { Feature, Polygon, Position } from "geojson";
import { EGYPT_OUTLINE } from "@/lib/geo/egypt-outline";

const WORLD_RING: Position[] = [
    [-10, -5],
    [70, -5],
    [70, 55],
    [-10, 55],
    [-10, -5],
];

const EGYPT_COAST_ANCHORS = {
    westernMediterranean: [24.688, 30.144],
    easternMediterranean: [34.2, 31.314],
    taba: [34.887, 29.49],
    southernRedSea: [36.884, 21.996],
} satisfies Record<string, Position>;

function getEgyptCoastSegment(start: Position, end: Position): Position[] {
    const ring =
        EGYPT_OUTLINE.geometry.type === "Polygon"
            ? EGYPT_OUTLINE.geometry.coordinates[0]
            : EGYPT_OUTLINE.geometry.coordinates[0]?.[0];

    if (!ring) {
        throw new Error("Egypt outline is missing its exterior boundary.");
    }

    const findPoint = (target: Position) =>
        ring.findIndex((point) => point[0] === target[0] && point[1] === target[1]);
    const startIndex = findPoint(start);
    const endIndex = findPoint(end);

    if (startIndex < 0 || endIndex < startIndex) {
        throw new Error("Egypt outline is missing a Mediterranean or Red Sea coast anchor.");
    }

    return ring.slice(startIndex, endIndex + 1);
}

function getMediterraneanRing(): Position[] {
    const coastline = getEgyptCoastSegment(
        EGYPT_COAST_ANCHORS.westernMediterranean,
        EGYPT_COAST_ANCHORS.easternMediterranean,
    );

    return [
        ...coastline,
        [34.2, 33.0],
        [24.981, 33.0],
        coastline[0],
    ];
}

function getRedSeaRing(): Position[] {
    const coastline = getEgyptCoastSegment(
        EGYPT_COAST_ANCHORS.taba,
        EGYPT_COAST_ANCHORS.southernRedSea,
    );

    return [
        ...coastline,
        [37.5, 21.996],
        [37.35, 22.5],
        [37.1, 23.2],
        [36.8, 24.0],
        [36.4, 25.0],
        [35.95, 26.0],
        [35.55, 27.0],
        [35.2, 28.0],
        [34.95, 29.0],
        EGYPT_COAST_ANCHORS.taba,
    ];
}

/**
 * Masks land and water outside Egypt and the adjacent seas. Egypt's detailed
 * boundary and coastline-derived sea rings remain visible.
 */
export function buildEgyptAndSeasMask(): Feature<Polygon> {
    const egyptParts =
        EGYPT_OUTLINE.geometry.type === "Polygon"
            ? [EGYPT_OUTLINE.geometry.coordinates]
            : EGYPT_OUTLINE.geometry.coordinates;
    const egyptRings = egyptParts.map((polygon) => polygon[0]);

    return {
        type: "Feature",
        properties: { name: "Egypt and adjacent seas" },
        geometry: {
            type: "Polygon",
            coordinates: [WORLD_RING, ...egyptRings, getMediterraneanRing(), getRedSeaRing()],
        },
    };
}
