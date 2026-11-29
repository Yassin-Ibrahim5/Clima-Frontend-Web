"use client";

import {GeoJSON, Pane} from "react-leaflet";
import type {FeatureCollection, MultiPolygon, Polygon} from "geojson";
import marineBoundaries from "@/lib/geo/egypt-adjacent-seas.geo.json";

// Public-domain Natural Earth 1:10m marine polygons, filtered to Egypt's nearby waters.
const MARINE_BOUNDARIES = marineBoundaries as unknown as FeatureCollection<Polygon | MultiPolygon>;

export function EgyptMarineBoundaries() {
    return (
        <Pane name="egypt-marine-boundaries" style={{zIndex: 460}}>
            <GeoJSON
                data={MARINE_BOUNDARIES}
                interactive={false}
                style={(feature) => {
                    const isGulf = feature?.properties?.featurecla === "gulf";
                    return {
                        color: isGulf ? "#155F73" : "#1D7186",
                        weight: isGulf ? 1.5 : 2,
                        opacity: 0.88,
                        fillColor: "#82C9D8",
                        fillOpacity: 0.18,
                        lineCap: "round",
                        lineJoin: "round",
                    };
                }}
            />
        </Pane>
    );
}
