"use client";

import "leaflet/dist/leaflet.css";
import {useEffect} from "react";
import {CircleMarker, MapContainer, TileLayer, Tooltip, useMap} from "react-leaflet";
import {LatLngTuple, latLngBounds, LatLngBounds} from "leaflet";
import type {Basemap, MapPoint} from "@/lib/mappers/climate-map";

const EGYPT_CENTER: LatLngTuple = [26.8, 30.0];

const BASEMAPS: Record<Basemap, { url: string, attribution: string; maxZoom: number }> = {
    osm: {
        url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19
    },
    satellite: {
        url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
        attribution: "Imagery &copy; Google",
        maxZoom: 20,
    },
}

function FitToPoints({points, focusCode}: { points: MapPoint[], focusCode?: string }) {
    const map = useMap();
    const signature = points.map((p) => `${p.geography}:${p.code}`).join("|");

    useEffect(() => {
        const focus = focusCode ? (
            points.find((p) => p.geography === "governorate" && p.code === focusCode)
        ) : undefined;
        if (focus) {
            map.flyTo([focus.lat, focus.lon], 8, {duration: 0.6});
            return;
        }
        if (points.length === 0) return;
        const bounds = latLngBounds(points.map((p) : LatLngTuple => [p.lat, p.lon]));
        if (bounds.isValid()) {
            map.fitBounds(bounds, {padding: [40, 40], maxZoom: 7});
        }
    }, [map, signature, focusCode, points]);
    return null;
}

interface ClimateMapProps {
    points: MapPoint[];
    colorFor: (value: number) => string;
    basemaps: Basemap[];
    focusCode?: string;
}

export function ClimateMap({points, colorFor, basemaps, focusCode}: ClimateMapProps) {
    const blended = basemaps.length > 1;

    useEffect(() => {
        console.table(points.slice(0,5));
    }, [points]);

    return (
        <MapContainer
            center={EGYPT_CENTER}
            zoom={6}
            minZoom={6}
            scrollWheelZoom={true}
            className={`h-full w-full`}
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
            <FitToPoints points={points} focusCode={focusCode}/>
            {points.map((p, index) => {
                const isArea = p.geography === "protected_area";
                const focused = !isArea && p.code === focusCode;
                return (
                    <CircleMarker
                        key={`${p.geography}:${p.code}:${index}`}
                        center={[p.lat, p.lon]}
                        radius={focused ? 16 : isArea ? 8 : 12}
                        pathOptions={{
                            color: focused ? "#030712" : isArea ? "#13583B" : "#FFFFFF",
                            weight: focused ? 3 : isArea ? 2 : 1.5,
                            fillColor: colorFor(p.value),
                            fillOpacity: 0.9,
                        }}
                    >
                        <Tooltip direction="top">
                            <strong>{p.name}</strong>
                            {isArea && (
                                <>
                                    <br/>
                                    <em>Protected area</em>
                                </>
                            )}
                            <br/>
                            {p.value.toFixed(1)} {p.unit}
                        </Tooltip>
                    </CircleMarker>
                )
            })}
        </MapContainer>
    )
}