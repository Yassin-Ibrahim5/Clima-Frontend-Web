"use client";

import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { getSectorChildren } from "@/lib/api/risk-rasters";
import type { SectorOption } from "@/lib/risk-map-data";

const chipClass =
  "min-h-10 min-w-0 w-full justify-start rounded-xl border border-gray-500 bg-gray-50 px-3 py-2 text-sm font-normal leading-5 whitespace-normal text-gray-950 shadow-none hover:bg-gray-50 hover:text-gray-950 aria-pressed:border-emerald-700 aria-pressed:bg-emerald-600 aria-pressed:text-white aria-pressed:hover:bg-emerald-600 data-[state=on]:bg-emerald-600 data-[state=on]:text-white data-pressed:bg-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

interface SectorFilterProps {
  sectors: SectorOption[];
  selected: string | null;
  onChange: (selected: SectorOption | null) => void;
}

function toSectorOption(
  child: {
    id: number;
    code: string;
    name_en: string;
  },
  parent: SectorOption,
): SectorOption {
  return {
    id: child.code,
    label: child.name_en,
    apiId: child.id,
    rootApiId: parent.rootApiId ?? parent.apiId,
  };
}

function SubsectorPanel({
  parent,
  path,
  depth,
  onSelect,
  onDeselect,
}: {
  parent: SectorOption;
  path: SectorOption[];
  depth: number;
  onSelect: (sector: SectorOption, depth: number) => void;
  onDeselect: (depth: number) => void;
}) {
  const childrenQuery = useQuery({
    queryKey: ["risk-map", "sector-children", parent.apiId],
    queryFn: ({ signal }) => {
      if (parent.apiId === undefined) {
        throw new Error("This sector does not have an API id.");
      }
      return getSectorChildren(parent.apiId, signal);
    },
    enabled: parent.apiId !== undefined,
    staleTime: Infinity,
  });
  const children =
    childrenQuery.data?.children.map((child) => toSectorOption(child, parent)) ??
    [];
  const selectedChild = path[0];

  if (childrenQuery.isPending) {
    return (
      <p className="mt-3 rounded-xl border border-gray-400 bg-emerald-100 px-3 py-3 text-sm text-gray-700">
        Loading subsectors...
      </p>
    );
  }

  if (childrenQuery.isError) {
    return (
      <div
        className="mt-3 rounded-xl border border-gray-400 bg-emerald-100 px-3 py-3 text-sm text-red-800"
        role="alert"
      >
        <p>{childrenQuery.error.message}</p>
        <button
          type="button"
          onClick={() => void childrenQuery.refetch()}
          className="mt-1 underline"
        >
          Retry loading subsectors
        </button>
      </div>
    );
  }

  if (children.length === 0) return null;

  return (
    <div className="mt-3 rounded-2xl border border-gray-400 bg-emerald-100 p-3">
      <ul className="grid grid-cols-2 gap-3">
        {children.map((child) => (
          <li key={child.id} className="min-w-0">
            <Toggle
              pressed={selectedChild?.id === child.id}
              onPressedChange={(pressed) => {
                if (pressed) onSelect(child, depth);
                else onDeselect(depth);
              }}
              className={chipClass}
            >
              {child.label}
            </Toggle>
          </li>
        ))}
      </ul>
      {selectedChild && selectedChild.apiId !== undefined && (
        <SubsectorPanel
          parent={selectedChild}
          path={path.slice(1)}
          depth={depth + 1}
          onSelect={onSelect}
          onDeselect={onDeselect}
        />
      )}
    </div>
  );
}

export function SectorFilter({
  sectors,
  selected,
  onChange,
}: SectorFilterProps) {
  const labelId = useId();
  const [selectedPath, setSelectedPath] = useState<SectorOption[]>([]);

  const handleSelect = (sector: SectorOption, depth: number) => {
    const nextPath = [...selectedPath.slice(0, depth + 1), sector];
    setSelectedPath(nextPath);
    onChange(sector);
  };

  const handleDeselect = (depth: number) => {
    const parent = selectedPath[depth];
    if (!parent) return;
    setSelectedPath((path) => path.slice(0, depth + 1));
    onChange(parent);
  };

  const activeRoot =
    selectedPath[0] ?? sectors.find((sector) => sector.id === selected);

  return (
    <div
      className="flex flex-col gap-2"
      role="group"
      aria-labelledby={labelId}
    >
      <div className="flex items-end justify-between">
        <span id={labelId} className="text-sm leading-5 text-black">
          Sectors
        </span>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setSelectedPath([]);
            onChange(null);
          }}
          className="h-auto p-0 text-xs font-normal leading-5 text-black hover:bg-transparent hover:underline"
        >
          Clear all
        </Button>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-4 px-2 py-2">
        {sectors.map((sector) => (
          <li key={sector.id} className="min-w-0">
            <Toggle
              pressed={
                selectedPath[0]?.id === sector.id ||
                (!selectedPath.length && selected === sector.id)
              }
              onPressedChange={(pressed) => {
                if (pressed) {
                  setSelectedPath([sector]);
                  onChange(sector);
                } else if (selectedPath[0]?.id === sector.id) {
                  setSelectedPath([]);
                  onChange(null);
                }
              }}
              className={chipClass}
            >
              {sector.label}
            </Toggle>
          </li>
        ))}
      </ul>

      {activeRoot?.apiId !== undefined && (
        <SubsectorPanel
          parent={activeRoot}
          path={selectedPath.slice(1)}
          depth={0}
          onSelect={handleSelect}
          onDeselect={handleDeselect}
        />
      )}
    </div>
  );
}
