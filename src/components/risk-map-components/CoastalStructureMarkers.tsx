"use client";

import { Fragment, useState } from "react";
import { CircleMarker, Pane, Popup } from "react-leaflet";
import type { CoastalStructureCollection, CoastalStructureProperties } from "@/lib/geo/coastal-structures";
import { useLocale } from "@/components/shared-components/locale-provider";
import { AnimatedStructureLine } from "@/components/risk-map-components/AnimatedStructureLine";
import { StructureDataPopup } from "@/components/risk-map-components/StructureDataPopup";

const STRUCTURE_COLOR = "#0e7490";
const RISK_LABELS: Record<string, string> = {
  G: "No Risk",
  Y: "Intermediate Risk",
  R: "High Risk",
};

function formatLength(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)} m`;
}

function formatCost(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function riskDescription(value: string | null, t: ReturnType<typeof useLocale>["t"]) {
  if (!value) return "—";
  const label = RISK_LABELS[value];
  return label ? `${value} · ${t(label)}` : value;
}

function CoastalStructurePopup({
  structure,
  coordinates,
  expanded,
  onCollapse,
}: {
  structure: CoastalStructureProperties;
  coordinates: [number, number];
  expanded: boolean;
  onCollapse: () => void;
}) {
  const { t } = useLocale();

  return (
    <StructureDataPopup
      name={structure.name}
      structureType={structure.structureType}
      category="Wave Coastal Structures"
      coordinates={coordinates}
      photoUrl={structure.photoUrl}
      sourceAttributes={structure.sourceAttributes}
      expanded={expanded}
      onCollapse={onCollapse}
      summaryFields={[
        { label: t("Structure length"), value: formatLength(structure.lengthM) },
        { label: t("Cost estimate · 2025"), value: formatCost(structure.costUsd2025) },
        { label: t("Risk flag · 2025"), value: riskDescription(structure.risk2025, t) },
      ]}
    />
  );
}

export function CoastalStructureMarkers({ data }: { data: CoastalStructureCollection }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  return (
    <Pane name="coastal-structure-markers" style={{ zIndex: 625 }}>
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
                fillColor: STRUCTURE_COLOR,
                opacity: expanded ? 0 : 1,
                fillOpacity: expanded ? 0 : 0.95,
              }}
              eventHandlers={{ click: () => setExpandedId(expanded ? null : feature.properties.id) }}
            >
              <Popup minWidth={290} maxWidth={320}>
                <CoastalStructurePopup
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
                color={STRUCTURE_COLOR}
                onCollapse={collapse}
              />
            )}
          </Fragment>
        );
      })}
    </Pane>
  );
}
