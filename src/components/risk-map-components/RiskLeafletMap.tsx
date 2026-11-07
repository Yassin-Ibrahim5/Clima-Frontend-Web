"use client";

import "leaflet/dist/leaflet.css";
import {useEffect, useState} from "react";
import {ImageOverlay, MapContainer, Pane, Rectangle, TileLayer} from "react-leaflet";
import type {RiskLayerSummary} from "@/lib/api";
import {BASEMAPS, type Basemap} from "@/lib/geo/basemaps";
import {MAP_SCOPE_BOUNDS, MAP_SCOPE_CENTER} from "@/lib/geo/map-scope";
import {EgyptAndSeasMask, LockToMapScope} from "@/components/shared-components/EgyptBounds";

interface RiskLeafletMapProps {
    layers: RiskLayerSummary[];
    basemaps: Basemap[];
    showBlack: boolean;
    showPng: boolean;
}

export function RiskLeafletMap({layers, basemaps, showBlack, showPng}: RiskLeafletMapProps) {
    const [mountId, setMountId] = useState<number | null>(null);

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
            maxBoundsViscosity={1}
            scrollWheelZoom
            className="h-full w-full bg-black"
        >
            {(["osm", "satellite"] as const)
                .filter((basemap) => basemaps.includes(basemap))
                .map((basemap) => (
                    <TileLayer
                        key={basemap}
                        url={BASEMAPS[basemap].url}
                        attribution={BASEMAPS[basemap].attribution}
                        maxZoom={BASEMAPS[basemap].maxZoom}
                        opacity={basemap === "satellite" && basemaps.length > 1 ? 0.55 : 1}
                    />
                ))}
            <LockToMapScope/>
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
                                opacity={0.8}
                                zIndex={10}
                            />
                        ) : null,
                    )}
                </Pane>
            )}
        </MapContainer>
    );
}
