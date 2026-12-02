"use client";

import { Fragment, useEffect, useRef } from "react";
import { Polyline } from "react-leaflet";
import type { Polyline as LeafletPolyline, LatLngExpression } from "leaflet";
import type { LineString, MultiLineString, Position } from "geojson";

type SourceLineGeometry = LineString | MultiLineString;

function splitLineAtPoint(line: Position[], point: [number, number]) {
  if (line.length < 2) return [line];

  const longitudeScale = Math.cos((point[1] * Math.PI) / 180);
  let nearest = { segmentIndex: 0, fraction: 0, distance: Number.POSITIVE_INFINITY };

  for (let index = 0; index < line.length - 1; index += 1) {
    const start = line[index];
    const end = line[index + 1];
    const dx = (end[0] - start[0]) * longitudeScale;
    const dy = end[1] - start[1];
    const px = (point[0] - start[0]) * longitudeScale;
    const py = point[1] - start[1];
    const lengthSquared = dx * dx + dy * dy;
    const fraction = lengthSquared === 0
      ? 0
      : Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSquared));
    const projectedX = start[0] + (end[0] - start[0]) * fraction;
    const projectedY = start[1] + (end[1] - start[1]) * fraction;
    const distance = ((projectedX - point[0]) * longitudeScale) ** 2 + (projectedY - point[1]) ** 2;

    if (distance < nearest.distance) nearest = { segmentIndex: index, fraction, distance };
  }

  const start = line[nearest.segmentIndex];
  const end = line[nearest.segmentIndex + 1];
  const split: Position = [
    start[0] + (end[0] - start[0]) * nearest.fraction,
    start[1] + (end[1] - start[1]) * nearest.fraction,
  ];
  const before = [split, ...line.slice(0, nearest.segmentIndex + 1).reverse()];
  const after = [split, ...line.slice(nearest.segmentIndex + 1)];

  return [before, after].filter((part) => part.length > 1);
}

function getPaths(geometry: SourceLineGeometry, point: [number, number]) {
  const parts = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
  let nearestPartIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  parts.forEach((part, partIndex) => {
    const splitParts = splitLineAtPoint(part, point);
    const first = splitParts[0]?.[0];
    if (!first) return;
    const longitudeScale = Math.cos((point[1] * Math.PI) / 180);
    const distance = ((first[0] - point[0]) * longitudeScale) ** 2 + (first[1] - point[1]) ** 2;
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestPartIndex = partIndex;
    }
  });

  return parts.flatMap((part, partIndex) =>
    partIndex === nearestPartIndex ? splitLineAtPoint(part, point) : [part],
  );
}

function AnimatedPath({
  positions,
  color,
  onCollapse,
}: {
  positions: LatLngExpression[];
  color: string;
  onCollapse: () => void;
}) {
  const lineRef = useRef<LeafletPolyline>(null);

  useEffect(() => {
    const path = lineRef.current?.getElement() as SVGPathElement | undefined;
    if (!path || typeof path.getTotalLength !== "function") return;

    const pathLength = path.getTotalLength();
    if (!Number.isFinite(pathLength) || pathLength <= 0) return;

    path.style.transition = "none";
    path.style.strokeDasharray = `${pathLength} ${pathLength}`;
    path.style.strokeDashoffset = `${pathLength}`;
    void path.getBoundingClientRect();

    const animationFrame = window.requestAnimationFrame(() => {
      path.style.transition = "stroke-dashoffset 850ms cubic-bezier(0.2, 0.7, 0.2, 1)";
      path.style.strokeDashoffset = "0";
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, []);

  return (
    <Polyline
      ref={lineRef}
      positions={positions}
      pathOptions={{ color, weight: 3.5, opacity: 0.95, lineCap: "round", lineJoin: "round" }}
      eventHandlers={{ click: onCollapse }}
    />
  );
}

export function AnimatedStructureLine({
  geometry,
  point,
  color,
  onCollapse,
}: {
  geometry: SourceLineGeometry;
  point: [number, number];
  color: string;
  onCollapse: () => void;
}) {
  const positions = getPaths(geometry, point).map((line) =>
    line.map(([longitude, latitude]) => [latitude, longitude] as LatLngExpression),
  );

  return (
    <Fragment>
      {positions.map((path, index) => (
        <AnimatedPath key={index} positions={path} color={color} onCollapse={onCollapse} />
      ))}
    </Fragment>
  );
}
