"use client";

import { Fragment, useState } from "react";
import { CircleMarker, Pane, Popup } from "react-leaflet";
import type { FloodStructureCollection, FloodStructureProperties } from "@/lib/geo/flood-structures";
import { useLocale } from "@/components/shared-components/locale-provider";
import { AnimatedStructureLine } from "@/components/risk-map-components/AnimatedStructureLine";
import { StructureDataPopup } from "@/components/risk-map-components/StructureDataPopup";

const FLOOD_STRUCTURE_COLOR = "#d97706";
const RISK_LABELS: Record<string, string> = {
  G: "No Risk",
  Y: "Intermediate Risk",
  R: "High Risk",
};

function formatNumber(value: number | null, suffix = "") {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)}${suffix}`;
}

function riskDescription(value: string | null, t: ReturnType<typeof useLocale>["t"]) {
  if (!value) return "—";
  const label = RISK_LABELS[value];
  return label ? `${value} · ${t(label)}` : value;
}

function FloodStructurePopup({
  structure,
  coordinates,
  expanded,
  onCollapse,
}: {
  structure: FloodStructureProperties;
  coordinates: [number, number];
  expanded: boolean;
  onCollapse: () => void;
}) {
  const { t } = useLocale();

  return (
    <StructureDataPopup
      name={structure.name}
      structureType={structure.structureType}
      category="Flood Structures"
      coordinates={coordinates}
      photoUrl={structure.photoUrl}
      sourceAttributes={structure.sourceAttributes}
      expanded={expanded}
      onCollapse={onCollapse}
      summaryFields={[
        { label: t("Dike number"), value: structure.dikeNo == null ? "—" : String(structure.dikeNo) },
        { label: t("Length"), value: formatNumber(structure.lengthM, " m") },
        { label: t("z value · source field"), value: formatNumber(structure.z) },
        { label: t("Risk flag · 2023 R500"), value: riskDescription(structure.risk2023R500, t) },
      ]}
    />
  );
}

export function FloodStructureMarkers({ data }: { data: FloodStructureCollection }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <Pane name="flood-structure-markers" style={{ zIndex: 624 }}>
      {data.features.map((feature) => {
        const coordinates = feature.geometry.coordinates as [number, number];
        const [longitude, latitude] = coordinates;
        const expanded = expandedId === feature.properties.id;
        const collapse = () => setExpandedId(null);

        return (
          <Fragment key={feature.properties.id}>
            <CircleMarker
              center={[latitude, longitude]}
              radius={5}
              pathOptions={{
                color: "#ffffff",
                weight: 1.5,
                fillColor: FLOOD_STRUCTURE_COLOR,
                opacity: expanded ? 0 : 1,
                fillOpacity: expanded ? 0 : 0.95,
              }}
              eventHandlers={{ click: () => setExpandedId(expanded ? null : feature.properties.id) }}
            >
              <Popup minWidth={290} maxWidth={320}>
                <FloodStructurePopup
                  structure={feature.properties}
                  coordinates={coordinates}
                  expanded={expanded}
                  onCollapse={collapse}
                />
              </Popup>
            </CircleMarker>
            {expanded && (
              <AnimatedStructureLine
                geometry={feature.properties.sourceGeometry}
                point={coordinates}
                color={FLOOD_STRUCTURE_COLOR}
                onCollapse={collapse}
              />
            )}
          </Fragment>
        );
      })}
    </Pane>
  );
}
