import type {Feature, Polygon} from "geojson";
import type {MarkazClimatePeriodPoint, MarkazFeatureCollection} from "@/lib/api/types/maps";
import type { LegendItem } from "@/components/shared-components/MapLegend";
import { CLASS_COLORS } from "@/lib/mappers/climate-map";

const LABELS = ["Very low", "Low", "Medium", "High", "Very high"];

export function buildMarkazScale(points: MarkazClimatePeriodPoint[]) {
    const values = points.map((point) => point.value).filter(Number.isFinite);
    if (!values.length) {
        return {colorFor: () => "#E5E7EB", legend: [] as LegendItem[]};
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = (max - min) / CLASS_COLORS.length;
    const colorFor = (value: number) => {
        if (step === 0) return CLASS_COLORS[0];
        return CLASS_COLORS[Math.min(CLASS_COLORS.length - 1, Math.floor((value - min) / step))];
    };
    const unit = points[0]?.unit ?? "";
    const legend = CLASS_COLORS.map((swatchColor, index) => {
        const from = min + step * index;
        const to = index === CLASS_COLORS.length - 1 ? max : min + step * (index + 1);
        return {
            label: LABELS[index],
            range: `${from.toFixed(1)} – ${to.toFixed(1)} ${unit}`.trim(),
            swatchColor,
        };
    });
    return {colorFor, legend};
}

export const markazValuesByCode = (points: MarkazClimatePeriodPoint[]) =>
    new Map(points.map((point) => [point.code, point]));

/** Covers Egypt outside the selected governorate, leaving its Markaz polygons visible as holes. */
export function buildMarkazOutsideMask(shapes: MarkazFeatureCollection): Feature<Polygon> | null {
    const selectedRings = shapes.features.flatMap((feature) => {
        const polygons = feature.geometry.type === "Polygon"
            ? [feature.geometry.coordinates]
            : feature.geometry.coordinates;
        return polygons.map((polygon) => polygon[0]).filter((ring) => ring?.length >= 4);
    });
    if (!selectedRings.length) return null;

    const egyptWindow: Polygon["coordinates"][number] = [
        [22, 20], [38.5, 20], [38.5, 33], [22, 33], [22, 20],
    ];
    return {
        type: "Feature",
        properties: {},
        geometry: {type: "Polygon", coordinates: [egyptWindow, ...selectedRings]},
    };
}
