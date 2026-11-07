"use client";

import { useEffect, useMemo } from "react";
import { GeoJSON, Pane, useMap } from "react-leaflet";
import { latLngBounds } from "leaflet";
import { EGYPT_LAND_BORDER, EGYPT_LIBYA_BORDER } from "@/lib/geo/egypt-land-border";
import { MAP_SCOPE_BOUNDS } from "@/lib/geo/map-scope";
import { buildEgyptAndSeasMask } from "@/lib/mappers/egypt-mask";

/**
 * Keeps the view within the regional map scope. Re-applies when the container is resized.
 */
export function LockToMapScope() {
    const map = useMap();

    useEffect(() => {
        const bounds = latLngBounds(MAP_SCOPE_BOUNDS).pad(0.05);

        const lock = () => {
            map.setMaxBounds(bounds);
            const minZoom = map.getBoundsZoom(bounds, false);
            map.setMinZoom(minZoom);
            if (map.getZoom() < minZoom) map.setZoom(minZoom);
        };
        lock();
        lock();
        map.on("resize", lock);
        return () => {
            map.off("resize", lock);
        };
    }, [map]);

    return null;
}

/** Masks everything except Egypt and adjacent seas, then draws Egypt's land border. */
export function EgyptAndSeasMask({
    fill = "#EAF3EE",
    border = "#13583B",
    showMask = true,
}: {
    fill?: string;
    border?: string;
    showMask?: boolean;
}) {
    const mask = useMemo(() => buildEgyptAndSeasMask(), []);

    return (
        <>
            {showMask && (
                <Pane name="egypt-seas-mask" style={{ zIndex: 450 }}>
                    <GeoJSON data={mask} interactive={false} style={{ stroke: false, fillColor: fill, fillOpacity: 1 }} />
                </Pane>
            )}
            <Pane name="egypt-border" style={{ zIndex: 455 }}>
                <GeoJSON
                    data={EGYPT_LAND_BORDER}
                    interactive={false}
                    style={{ color: border, weight: 1.5, fill: false }}
                />
            </Pane>
            <Pane name="egypt-libya-border" style={{ zIndex: 460 }}>
                <GeoJSON
                    data={EGYPT_LIBYA_BORDER}
                    interactive={false}
                    style={{ color: border, weight: 2.5, fill: false }}
                />
            </Pane>
        </>
    );
}