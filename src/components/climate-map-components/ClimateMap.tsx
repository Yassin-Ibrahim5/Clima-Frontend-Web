"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import {
    CircleMarker,
    GeoJSON,
    MapContainer,
    TileLayer,
    Tooltip,
    useMap,
} from "react-leaflet";
import {
    geoJSON as leafletGeoJSON,
    latLngBounds,
    type LatLngBounds,
    type LatLngTuple,
    type Path,
} from "leaflet";
import {
    joinGovernorates,
    type GovernorateShapes,
    type MapPoint,
} from "@/lib/mappers/climate-map";
import {BASEMAPS, type Basemap} from "@/lib/geo/basemaps";
import { MAP_SCOPE_CENTER } from "@/lib/geo/map-scope";
import { EgyptAndSeasMask, LockToMapScope } from "../shared-components/EgyptBounds";

/** Re-frames the map when the SET of features changes (not on every value change). */
function FitToPoints({
                         points,
                         focusCode,
                         focusBounds,
                     }: {
    points: MapPoint[];
    focusCode?: string;
    focusBounds?: LatLngBounds;
}) {
    const map = useMap();
    const signature = points.map((p) => `${p.geography}:${p.code}`).join("|");
    const hasFocusBounds = !!focusBounds;

    useEffect(() => {
        if (focusBounds?.isValid()) {
            map.fitBounds(focusBounds, { padding: [30, 30], maxZoom: 9 });
            return;
        }
        const focus = focusCode
            ? points.find((p) => p.geography === "governorate" && p.code === focusCode)
            : undefined;
        if (focus) {
            map.flyTo([focus.lat, focus.lon], 8, { duration: 0.6 });
            return;
        }
        if (points.length === 0) return;

        const bounds = latLngBounds(points.map((p): LatLngTuple => [p.lat, p.lon]));
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 7 });
        }
        // `points` / `focusBounds` are read via `signature` / `hasFocusBounds`
        // so the user's zoom isn't reset on every refetch.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, signature, focusCode, hasFocusBounds]);

    return null;
}

interface ClimateMapProps {
    points: MapPoint[];
    colorFor: (value: number) => string;
    /** Selected basemaps, bottom to top. Empty = no tiles. */
    basemaps: Basemap[];
    /** Whether any map layer is selected. */
    hasVisibleLayers: boolean;
    /** Governorate boundaries. Without them governorates fall back to circles. */
    shapes?: GovernorateShapes;
    /** Governorate code to zoom to and outline. */
    focusCode?: string;
}

export function ClimateMap({
                               points,
                               colorFor,
                               basemaps,
                               hasVisibleLayers,
                               shapes,
                               focusCode,
                           }: ClimateMapProps) {
    // A fresh id every time this component (re)mounts. Used as the MapContainer `key`,
    // it gives Leaflet a brand-new DOM node, which avoids "Map container is being reused"
    // (React StrictMode, Fast Refresh, and Next keeping the old page alive on back-navigation).
    const [mountId, setMountId] = useState<number | null>(null);
    useEffect(() => {
        const id = Math.random();
        queueMicrotask(() => setMountId(id));
        return () => setMountId(null); // destroys the map cleanly when hidden/unmounted
    }, []);

    // With both basemaps on, the satellite layer is blended over OpenStreetMap.
    const blended = basemaps.length > 1;

    const { areas, noData, fallback } = useMemo(
        () => joinGovernorates(points, shapes),
        [points, shapes]
    );
    const areaPoints = useMemo(() => points.filter((p) => p.geography === "protected_area"), [points]);

    // Tell the developer which governorates couldn't be matched to a boundary.
    useEffect(() => {
        if (shapes && fallback.length > 0) {
            console.warn(
                "Governorates with no boundary match (add aliases in lib/mappers/climate-map.ts):",
                fallback.map((p) => `${p.code} / ${p.name}`)
            );
        }
    }, [shapes, fallback]);

    const focusArea = focusCode ? areas.find((a) => a.point.code === focusCode) : undefined;
    const focusBounds = useMemo(
        () => (focusArea ? leafletGeoJSON(focusArea.feature).getBounds() : undefined),
        [focusArea]
    );

    if (mountId === null) return null; // all hooks are above this line

    return (
        <MapContainer
            key={mountId}
            center={MAP_SCOPE_CENTER}
            zoom={7}
            maxBoundsViscosity={1}

            scrollWheelZoom
            className="h-full w-full bg-black"
        >
            {basemaps.map((b) => (
                <TileLayer
                    key={b}
                    url={BASEMAPS[b].url}
                    attribution={BASEMAPS[b].attribution}
                    maxZoom={BASEMAPS[b].maxZoom}
                    opacity={b === "satellite" && blended ? 0.55 : 1}
                />
            ))}
            <LockToMapScope />
            {hasVisibleLayers && <EgyptAndSeasMask />}
            <FitToPoints points={points} focusCode={focusCode} focusBounds={focusBounds} />

            {/* Governorates without data: neutral grey */}
            {hasVisibleLayers && noData.map((f) => (
                <GeoJSON
                    key={`nodata-${f.properties.key}`}
                    data={f}
                    style={{ color: "#9CA3AF", weight: 1, fillColor: "#E5E7EB", fillOpacity: 0.35 }}
                >
                    <Tooltip sticky>
                        <strong>{f.properties.name_en}</strong>
                        <br />
                        No data
                    </Tooltip>
                </GeoJSON>
            ))}

            {/* Governorates with data: the whole area is coloured */}
            {hasVisibleLayers && areas.map(({ feature, point }) => {
                const fill = colorFor(point.value);
                const focused = point.code === focusCode;
                const baseWeight = focused ? 3 : 1.2;
                return (
                    <GeoJSON
                        key={`${feature.properties.key}-${fill}-${focused}`}
                        data={feature}
                        style={{
                            color: focused ? "#030712" : "#ffffff",
                            weight: baseWeight,
                            fillColor: fill,
                            fillOpacity: 0.8,
                        }}
                        eventHandlers={{
                            mouseover: (e) => (e.propagatedFrom as Path | undefined)?.setStyle({ weight: 3 }),
                            mouseout: (e) =>
                                (e.propagatedFrom as Path | undefined)?.setStyle({ weight: baseWeight }),
                        }}
                    >
                        <Tooltip sticky>
                            <strong>{point.name}</strong>
                            <br />
                            {point.value.toFixed(1)} {point.unit}
                        </Tooltip>
                    </GeoJSON>
                );
            })}

            {/* Governorates we couldn't match to a boundary keep their circle */}
            {hasVisibleLayers && fallback.map((p) => (
                <CircleMarker
                    key={`fallback-${p.code}`}
                    center={[p.lat, p.lon]}
                    radius={p.code === focusCode ? 16 : 12}
                    pathOptions={{
                        color: p.code === focusCode ? "#030712" : "#ffffff",
                        weight: p.code === focusCode ? 3 : 1.5,
                        fillColor: colorFor(p.value),
                        fillOpacity: 0.9,
                    }}
                >
                    <Tooltip direction="top">
                        <strong>{p.name}</strong>
                        <br />
                        {p.value.toFixed(1)} {p.unit}
                    </Tooltip>
                </CircleMarker>
            ))}

            {/* Protected areas have no boundaries in the API, so they stay as small markers */}
            {hasVisibleLayers && areaPoints.map((p) => (
                <CircleMarker
                    key={`protected_area:${p.code}`}
                    center={[p.lat, p.lon]}
                    radius={8}
                    pathOptions={{
                        color: "#13583B",
                        weight: 2,
                        fillColor: colorFor(p.value),
                        fillOpacity: 0.9,
                    }}
                >
                    <Tooltip direction="top">
                        <strong>{p.name}</strong>
                        <br />
                        <em>Protected area</em>
                        <br />
                        {p.value.toFixed(1)} {p.unit}
                    </Tooltip>
                </CircleMarker>
            ))}
        </MapContainer>
    );
}