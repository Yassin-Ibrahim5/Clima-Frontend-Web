"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import {
    CircleMarker,
    GeoJSON,
    MapContainer,
    Pane,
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
import type {MarkazFeatureCollection} from "@/lib/api/types/maps";
import { EgyptMask, LockToEgypt } from "../shared-components/EgyptBounds";
import {buildMarkazOutsideMask} from "@/lib/mappers/markaz-map";

const EGYPT_CENTER: LatLngTuple = [26.8, 30.0];

function LockToMarkazArea({bounds}: {bounds?: LatLngBounds}) {
    const map = useMap();
    useEffect(() => {
        if (!bounds?.isValid()) return;
        const limitBounds = bounds.pad(0.08);
        const applyLimit = () => {
            map.setMaxBounds(limitBounds);
            map.setMinZoom(map.getBoundsZoom(limitBounds, false));
        };
        applyLimit();
        map.fitBounds(bounds, {padding: [28, 28], maxZoom: 10});
        map.on("resize", applyLimit);
        return () => { map.off("resize", applyLimit); };
    }, [map, bounds]);
    return null;
}

const BASEMAPS: Record<Basemap, { url: string; attribution: string; maxZoom: number }> = {
    osm: {
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
    },
    // Google's tile URL isn't covered by a public licence for third-party sites.
    // For a free alternative use Esri World Imagery:
    // https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}
    satellite: {
        url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        attribution: "Imagery &copy; Google",
        maxZoom: 20,
    },
};

/** Re-frames the map when the SET of features changes (not on every value change). */
function FitToPoints({
                         points,
                         focusCode,
                         focusBounds,
                         focusSignature,
                     }: {
    points: MapPoint[];
    focusCode?: string;
    focusBounds?: LatLngBounds;
    focusSignature?: string;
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
    }, [map, signature, focusCode, hasFocusBounds, focusSignature]);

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
    /** Markaz polygons and the selected governorate-wide profile average. */
    markazShapes?: MarkazFeatureCollection;
    markazValue?: number | null;
    markazUnit?: string;
}

export function ClimateMap({ points, colorFor, basemaps, shapes, focusCode, markazShapes, markazValue, markazUnit = "" }: ClimateMapProps) {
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
    const markazBounds = useMemo(
        () => markazShapes?.features.length ? leafletGeoJSON(markazShapes).getBounds() : undefined,
        [markazShapes]
    );
    const markazOutsideMask = useMemo(
        () => markazShapes ? buildMarkazOutsideMask(markazShapes) : null,
        [markazShapes]
    );
    const markazSignature = markazShapes?.features.map((feature) => feature.properties.code).join("|");
    const hasMarkazBounds = !!markazBounds?.isValid();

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
            {hasMarkazBounds ? <LockToMarkazArea bounds={markazBounds} /> : <LockToEgypt />}
            <EgyptMask />
            {markazOutsideMask && (
                <Pane name="climate-selected-governorate-mask" style={{zIndex: 460}}>
                    <GeoJSON data={markazOutsideMask} interactive={false} style={{stroke: false, fillColor: "#EAF3EE", fillOpacity: 1, fillRule: "evenodd"}} />
                </Pane>
            )}
            <FitToPoints points={points} focusCode={focusCode} focusBounds={hasMarkazBounds ? undefined : focusBounds} focusSignature={hasMarkazBounds ? markazSignature : undefined} />

            {/* Governorates without data: neutral grey */}
            {hasVisibleLayers && noData.map((f) => (
                <GeoJSON
                    key={`nodata-${f.properties.key}`}
                    data={f}
                    style={{ color: "#9CA3AF", weight: 1, fillColor: "#E5E7EB", fillOpacity: 0.35 }}
                >
                    <Tooltip sticky opacity={1} className="markaz-map-tooltip">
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
                        <Tooltip sticky opacity={1} className="markaz-map-tooltip">
                            <strong>{point.name}</strong>
                            <br />
                            {point.value.toFixed(1)} {point.unit}
                        </Tooltip>
                    </GeoJSON>
                );
            })}

            {/* Markaz boundaries display the selected governorate-wide profile value. */}
            {markazShapes?.features.length ? <Pane name="climate-selected-markaz-polygons" style={{zIndex: 465}}>{markazShapes.features.map((feature) => {
                const value = markazValue != null && Number.isFinite(markazValue) ? markazValue : null;
                const baseWeight = 1.1;
                return (
                    <GeoJSON
                        key={`markaz-${feature.properties.code}-${value ?? "no-data"}`}
                        data={feature}
                        style={{
                            color: "#ffffff",
                            weight: baseWeight,
                            fillColor: value !== null ? colorFor(value) : "#9CA3AF",
                            fillOpacity: value !== null ? 0.82 : 0.38,
                        }}
                        eventHandlers={{
                            mouseover: (e) => (e.propagatedFrom as Path | undefined)?.setStyle({weight: 2.5}),
                            mouseout: (e) => (e.propagatedFrom as Path | undefined)?.setStyle({weight: baseWeight}),
                        }}
                    >
                        <Tooltip sticky opacity={1} className="markaz-map-tooltip">
                            <strong>{feature.properties.name_en || feature.properties.name_ar}</strong>
                            <br />
                            {value !== null
                                ? `Governorate average: ${value.toFixed(2)} ${markazUnit}`
                                : "No governorate data for this period"}
                        </Tooltip>
                    </GeoJSON>
                );
            })}</Pane> : null}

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
