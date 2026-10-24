"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, ImageOverlay, useMap } from "react-leaflet";
import type { LatLngBoundsExpression, LatLngTuple } from "leaflet";
import type { RiskLayerSummary } from "@/lib/api";

const EGYPT_BOUNDS: LatLngBoundsExpression = [
  [21.7, 24.5],
  [31.8, 37.0],
];
const EGYPT_CENTER: LatLngTuple = [26.8, 30.8];

function FitEgyptBounds() {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(EGYPT_BOUNDS, { padding: [12, 12] });
  }, [map]);

  return null;
}

export function RiskLeafletMap({ layers }: { layers: RiskLayerSummary[] }) {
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
      center={EGYPT_CENTER}
      zoom={5}
      minZoom={4}
      maxZoom={18}
      scrollWheelZoom
      className="h-full w-full"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
        maxZoom={19}
      />
      <FitEgyptBounds />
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
    </MapContainer>
  );
}
