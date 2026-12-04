"use client";

import "leaflet/dist/leaflet.css";
import {useEffect, useMemo, useState} from "react";
import {GeoJSON, ImageOverlay, MapContainer, Pane, Rectangle, TileLayer, Tooltip, useMap} from "react-leaflet";
import type {LatLngBounds} from "leaflet";
import type {Map as LeafletMap} from "leaflet";
import type {Feature, MultiPolygon, Polygon} from "geojson";
import {geoJSON as leafletGeoJSON, latLngBounds} from "leaflet";
import type {MarkazFeatureCollection, RiskLayerSummary, RiskMarkazSummary} from "@/lib/api";
import {BASEMAPS, type Basemap} from "@/lib/geo/basemaps";
import {MAP_SCOPE_BOUNDS, MAP_SCOPE_CENTER} from "@/lib/geo/map-scope";
import {EgyptAndSeasMask, LockToMapScope} from "@/components/shared-components/EgyptBounds";
import {buildMarkazOutsideMask} from "@/lib/mappers/markaz-map";
import {CoastalStructureMarkers} from "@/components/risk-map-components/CoastalStructureMarkers";
import {FloodStructureMarkers} from "@/components/risk-map-components/FloodStructureMarkers";
import type {CoastalStructureCollection} from "@/lib/geo/coastal-structures";
import type {FloodStructureCollection} from "@/lib/geo/flood-structures";
import type {CoastalSea} from "@/lib/risk-map-data";

const comparisonMapGroups = new Map<string, Set<LeafletMap>>();

function SyncMapNavigation({group}: {group: string}) {
    const map = useMap();
    useEffect(() => {
        const maps = comparisonMapGroups.get(group) ?? new Set<LeafletMap>();
        maps.add(map);
        comparisonMapGroups.set(group, maps);
        const sync = () => {
            const center = map.getCenter();
            const zoom = map.getZoom();
            maps.forEach((other) => {
                if (other === map) return;
                const otherCenter = other.getCenter();
                if (Math.abs(otherCenter.lat - center.lat) > 1e-7 || Math.abs(otherCenter.lng - center.lng) > 1e-7 || other.getZoom() !== zoom) {
                    other.setView(center, zoom, {animate: false});
                }
            });
        };
        map.on("moveend", sync);
        return () => {
            map.off("moveend", sync);
            maps.delete(map);
            if (!maps.size) comparisonMapGroups.delete(group);
        };
    }, [group, map]);
    return null;
}

function FocusCoastalSea({
    sea,
    selectedBounds,
}: {
    sea: CoastalSea | null;
    selectedBounds?: LatLngBounds;
}) {
    const map = useMap();

    useEffect(() => {
        if (selectedBounds?.isValid() || sea === null) return;
        const bounds = sea === "mediterranean"
            ? latLngBounds([[29.65, 24.5], [32.45, 34.8]])
            : latLngBounds([[21.7, 32.5], [30.1, 37.5]]);

        map.fitBounds(bounds, {padding: [24, 24], maxZoom: 8, animate: false});
    }, [map, sea, selectedBounds]);

    return null;
}

function LockToSelectedArea({bounds}: {bounds: LatLngBounds}) {
    const map = useMap();

    useEffect(() => {
        if (!bounds.isValid()) return;
        const limitBounds = bounds.pad(0.08);
        const applyLimit = () => {
            map.setMaxBounds(limitBounds);
            map.setMinZoom(map.getBoundsZoom(limitBounds, false));
        };
        applyLimit();
        map.fitBounds(bounds, {padding: [24, 24], maxZoom: 10, animate: false});
        map.on("resize", applyLimit);
        return () => {
            map.off("resize", applyLimit);
            map.setMaxBounds(latLngBounds(MAP_SCOPE_BOUNDS).pad(0.05));
            map.setMinZoom(0);
        };
    }, [map, bounds]);

    return null;
}

function FitGovernorate({bounds}: {bounds: LatLngBounds}) {
    const map = useMap();

    useEffect(() => {
        const fit = () => { map.fitBounds(bounds, {padding: [24, 24], maxZoom: 10, animate: false}); };
        fit();
        map.on("resize", fit);
        return () => { map.off("resize", fit); };
    }, [map, bounds]);

    return null;
}

function KeepTooltipsOnTop() {
    const map = useMap();

    useEffect(() => {
        const tooltipPane = map.getPane("tooltipPane");
        if (tooltipPane) tooltipPane.style.zIndex = "1100";
    }, [map]);

    return null;
}

export function RiskLeafletMap({
    layers,
    basemaps,
    showBlack,
    showPng,
    rasterOpacity = 0.8,
    layerOpacities,
    governorateBoundary,
    markazShapes,
    markazRiskSummaries,
    selectedMarkazCode,
    arabicLabels = false,
    onMarkazClick,
    showWaveStructures = false,
    showFloodStructures = false,
    coastalSea = null,
    waveStructures,
    floodStructures,
    syncGroup,
    onRasterError,
}: {
    layers: RiskLayerSummary[];
    basemaps: Basemap[];
    showBlack: boolean;
    showPng: boolean;
    rasterOpacity?: number;
    layerOpacities?: Readonly<Record<number, number>>;
    governorateBoundary?: Feature<Polygon | MultiPolygon>;
    markazShapes?: MarkazFeatureCollection;
    markazRiskSummaries?: RiskMarkazSummary[];
    selectedMarkazCode?: string;
    arabicLabels?: boolean;
    onMarkazClick?: (code: string) => void;
    showWaveStructures?: boolean;
    showFloodStructures?: boolean;
    coastalSea?: CoastalSea | null;
    waveStructures?: CoastalStructureCollection;
    floodStructures?: FloodStructureCollection;
    syncGroup?: string;
    onRasterError?: (layerId: number) => void;
}) {
    const [mountId, setMountId] = useState<number | null>(null);
    const selectedArea = governorateBoundary ?? markazShapes;
    const selectedBounds = useMemo(
        () => selectedArea ? leafletGeoJSON(selectedArea).getBounds() : undefined,
        [selectedArea],
    );
    const outsideMask = useMemo(
        () => {
            const shapes = governorateBoundary ? {type: "FeatureCollection" as const, features: [governorateBoundary]} : markazShapes;
            return shapes ? buildMarkazOutsideMask(shapes) : null;
        },
        [governorateBoundary, markazShapes],
    );
    const summaryByMarkaz = useMemo(
        () =>
            new Map(
                (markazRiskSummaries ?? []).map((summary) => [
                    summary.markaz_code.toLowerCase(),
                    summary,
                ]),
            ),
        [markazRiskSummaries],
    );
    const blended = basemaps.length > 1;

    useEffect(() => {
        const id = Math.random();
        queueMicrotask(() => setMountId(id));
        return () => setMountId(null);
    }, []);

    if (mountId === null) return null;

    return (
        <MapContainer
            key={mountId}
            center={MAP_SCOPE_CENTER}
            zoom={6}
            preferCanvas
            maxBoundsViscosity={1}
            scrollWheelZoom
            className="h-full w-full bg-black"
        >
            <KeepTooltipsOnTop />
            {syncGroup ? <SyncMapNavigation group={syncGroup}/> : null}
            {basemaps.map((basemap) => (
                <TileLayer
                    key={basemap}
                    url={BASEMAPS[basemap].url}
                    attribution={BASEMAPS[basemap].attribution}
                    maxZoom={BASEMAPS[basemap].maxZoom}
                    opacity={basemap === "satellite" && blended ? 0.55 : 1}
                />
            ))}
            {selectedBounds?.isValid() && governorateBoundary ? (
                <>
                    <LockToMapScope/>
                    <FitGovernorate bounds={selectedBounds}/>
                </>
            ) : selectedBounds?.isValid() ? (
                <LockToSelectedArea bounds={selectedBounds}/>
            ) : (
                <LockToMapScope/>
            )}
            <FocusCoastalSea sea={coastalSea} selectedBounds={selectedBounds}/>
            {(basemaps.length > 0 || showPng) && (
                <EgyptAndSeasMask showMask={!basemaps.includes("satellite")}/>
            )}
            {showBlack && (
                <Pane name="risk-black-background" style={{zIndex: 500}}>
                    <Rectangle
                        bounds={MAP_SCOPE_BOUNDS}
                        interactive={false}
                        pathOptions={{stroke: false, fillColor: "#000000", fillOpacity: 0.65}}
                    />
                </Pane>
            )}
            {showPng && (
                <Pane name="risk-png-overlays" style={{zIndex: 550}}>
                    {layers.map((layer) =>
                        layer.leaflet_bounds ? (
                            <ImageOverlay
                                key={layer.id}
                                url={layer.preview_url}
                                bounds={layer.leaflet_bounds}
                                className="risk-raster-pixels"
                                opacity={layerOpacities?.[layer.id] ?? rasterOpacity}
                                zIndex={10}
                                eventHandlers={{error: () => onRasterError?.(layer.id)}}
                            />
                        ) : null,
                    )}
                </Pane>
            )}
            {showWaveStructures && coastalSea !== "red-sea" && waveStructures?.features.length ? (
                <CoastalStructureMarkers data={waveStructures}/>
            ) : null}
            {showFloodStructures && coastalSea !== "red-sea" && floodStructures?.features.length ? (
                <FloodStructureMarkers data={floodStructures}/>
            ) : null}
            {outsideMask && (
                <Pane name="selected-geography-mask" style={{zIndex: 560}}>
                    <GeoJSON data={outsideMask} interactive={false} style={{stroke: false, fillColor: "#EAF3EE", fillOpacity: 1, fillRule: "evenodd"}} />
                </Pane>
            )}
            {governorateBoundary && (
                <Pane name="selected-governorate-boundary" style={{zIndex: 562}}>
                    <GeoJSON data={governorateBoundary} interactive={false} style={{color: "#065f46", weight: 2, fill: false}} />
                </Pane>
            )}
            {markazShapes?.features.length ? (
                <Pane name="selected-markaz-boundaries" style={{zIndex: 565}}>
                    {markazRiskSummaries === undefined ? (
                        markazShapes.features.map((feature) => {
                            const isSelected = selectedMarkazCode?.toLowerCase() === feature.properties.code.toLowerCase();
                            return (
                                <GeoJSON
                                    key={`markaz-boundary-${feature.properties.code}`}
                                    data={feature}
                                    interactive={Boolean(onMarkazClick)}
                                    eventHandlers={onMarkazClick ? {
                                        click: () => onMarkazClick(feature.properties.code),
                                    } : undefined}
                                    style={{
                                        color: isSelected ? "#facc15" : "#ffffff",
                                        weight: isSelected ? 3 : 1.25,
                                        fillColor: isSelected ? "#facc15" : "#94a3b8",
                                        fillOpacity: isSelected ? 0.06 : 0.01,
                                        fill: true,
                                    }}
                                >
                                    {onMarkazClick && (
                                        <Tooltip
                                            sticky={!isSelected}
                                            permanent={isSelected}
                                            direction={isSelected ? "center" : "top"}
                                            opacity={1}
                                            pane="tooltipPane"
                                            className="markaz-map-tooltip"
                                        >
                                            <strong>{arabicLabels ? feature.properties.name_ar || feature.properties.name_en : feature.properties.name_en || feature.properties.name_ar}</strong>
                                            {isSelected && (
                                                <>
                                                    <br />
                                                    {arabicLabels ? "بكسلات الراستر الأصلية داخل المركز" : "Original raster pixels inside this Markaz"}
                                                </>
                                            )}
                                        </Tooltip>
                                    )}
                                </GeoJSON>
                            );
                        })
                    ) : markazShapes.features.map((feature) => {
                        const summary = summaryByMarkaz.get(feature.properties.code.toLowerCase());
                        const meanValue = summary?.mean_value;
                        const hasValue = meanValue != null && Number.isFinite(meanValue);
                        const isHighlighted = selectedMarkazCode?.toLowerCase() === feature.properties.code.toLowerCase();
                        return (
                            <GeoJSON
                                key={`markaz-risk-${feature.properties.code}-${summary?.mean_value ?? "no-data"}`}
                                data={feature}
                                interactive
                                eventHandlers={onMarkazClick ? {
                                    click: () => onMarkazClick(feature.properties.code),
                                } : undefined}
                                style={{
                                    color: "#ffffff",
                                    weight: 1.25,
                                    fillColor: hasValue && summary ? summary.risk_color : "#94a3b8",
                                    fillOpacity: markazRiskSummaries === undefined ? 0.01 : 0.92,
                                    fill: true,
                                }}
                            >
                                <Tooltip
                                    sticky={!isHighlighted}
                                    permanent={isHighlighted}
                                    direction={isHighlighted ? "center" : "top"}
                                    opacity={1}
                                    pane="tooltipPane"
                                    className="markaz-map-tooltip"
                                >
                                    <strong>{arabicLabels ? feature.properties.name_ar || feature.properties.name_en : feature.properties.name_en || feature.properties.name_ar}</strong>
                                    <br />
                                    {hasValue && summary && meanValue != null
                                        ? <>{meanValue.toFixed(2)} · {arabicLabels ? summary.risk_label_ar : summary.risk_label_en} · {summary.pixel_count} {arabicLabels ? "بكسل" : "pixels"}</>
                                        : arabicLabels ? "لا توجد بيانات لهذه المنطقة" : "No raster data inside this Markaz"}
                                </Tooltip>
                            </GeoJSON>
                        );
                    })}
                </Pane>
            ) : null}
        </MapContainer>
    );
}
