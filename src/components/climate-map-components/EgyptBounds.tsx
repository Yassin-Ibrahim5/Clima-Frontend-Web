"use client";

import { useEffect, useMemo } from "react";
import { GeoJSON, Pane, useMap } from "react-leaflet";
import { latLngBounds } from "leaflet";
import { EGYPT_BOUNDS, EGYPT_OUTLINE } from "@/lib/geo/egypt-outline";
import { buildEgyptMask } from "@/lib/mappers/egypt-mask";

/**
 * Keeps the view on Egypt: the user can't pan away and can't zoom out past the
 * point where Egypt fills the map. Re-applies when the container is resized.
 * Place it BEFORE any component that moves the map (e.g. FitToPoints).
 */
export function LockToEgypt() {
    const map = useMap();

    useEffect(() => {
        const bounds = latLngBounds(EGYPT_BOUNDS).pad(0.05);

        const lock = () => {
            map.setMaxBounds(bounds);
            const minZoom = map.getBoundsZoom(bounds, false);
            map.setMinZoom(minZoom);
            if (map.getZoom() < minZoom) map.setZoom(minZoom);
        };

        lock();
        map.fitBounds(bounds, { animate: false });
        map.on("resize", lock);
        return () => {
            map.off("resize", lock);
        };
    }, [map]);

    return null;
}

/** Paints over everything outside Egypt and draws Egypt's border. Not interactive. */
export function EgyptMask({ fill = "#EAF3EE", border = "#13583B" }: { fill?: string; border?: string }) {
    const mask = useMemo(() => buildEgyptMask(EGYPT_OUTLINE), []);

    return (
        <>
            <Pane name="egypt-mask" style={{ zIndex: 450 }}>
                <GeoJSON data={mask} interactive={false} style={{ stroke: false, fillColor: fill, fillOpacity: 1 }} />
            </Pane>
            <Pane name="egypt-border" style={{ zIndex: 455 }}>
                <GeoJSON
                    data={EGYPT_OUTLINE}
                    interactive={false}
                    style={{ color: border, weight: 1.5, fill: false }}
                />
            </Pane>
        </>
    );
}