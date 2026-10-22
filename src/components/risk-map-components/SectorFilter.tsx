"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { getSectorChildren } from "@/lib/api/risk-rasters";
import type { SectorOption } from "@/lib/risk-map-data";

const chipClass =
  "h-9 min-w-0 flex-1 justify-center rounded-xl border border-gray-500 bg-gray-50 px-2 py-1.5 text-xs font-normal text-gray-950 shadow-none hover:bg-gray-50 hover:text-gray-950 aria-pressed:bg-green-400 aria-pressed:hover:bg-green-400 data-[state=on]:bg-green-400 data-pressed:bg-green-400 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

interface SectorFilterProps {
  sectors: SectorOption[];
  selected: string | null;
  onChange: (selected: SectorOption | null) => void;
}

function SectorTreeItem({
  sector,
  selected,
  onChange,
  depth,
}: {
  sector: SectorOption;
  selected: string | null;
  onChange: (selected: SectorOption | null) => void;
  depth: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const childrenQuery = useQuery({
    queryKey: ["risk-map", "sector-children", sector.apiId],
    queryFn: ({ signal }) => {
      if (sector.apiId === undefined) {
        throw new Error("This sector does not have an API id.");
      }
      return getSectorChildren(sector.apiId, signal);
    },
    enabled: sector.apiId !== undefined,
    staleTime: Infinity,
  });
  const children =
    childrenQuery.data?.children.map((child) => ({
      id: child.code,
      label: child.name_en,
      apiId: child.id,
      rootApiId: sector.rootApiId ?? sector.apiId,
    })) ?? [];
  const hasApiId = sector.apiId !== undefined;

  return (
    <li className="min-w-0">
      <div className="flex items-center gap-1">
        <Toggle
          pressed={selected === sector.id}
          onPressedChange={(pressed) => {
            onChange(pressed ? sector : null);
          }}
          className={chipClass}
        >
          {sector.label}
        </Toggle>
        {hasApiId && children.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`${expanded ? "Hide" : "Show"} sub-sectors of ${sector.label}`}
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="size-9 shrink-0 border-gray-500 bg-gray-50 text-gray-950 hover:bg-green-100"
          >
            {expanded ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
        )}
      </div>
      {expanded && (
        <div
          className="mt-2 border-l-2 border-emerald-600 pl-2"
          style={{ marginLeft: Math.min(depth * 4, 24) }}
        >
          {children.length > 0 && (
            <ul className="flex flex-col gap-2">
              {children.map((child) => (
                <SectorTreeItem
                  key={child.id}
                  sector={child}
                  selected={selected}
                  onChange={onChange}
                  depth={depth + 1}
                />
              ))}
            </ul>
          )}
        </div>
      )}
      {hasApiId && childrenQuery.isError && (
        <div className="py-2 text-xs text-red-800" role="alert">
          <p>{childrenQuery.error.message}</p>
          <button
            type="button"
            onClick={() => void childrenQuery.refetch()}
            className="mt-1 underline"
          >
            Retry loading sub-sectors
          </button>
        </div>
      )}
    </li>
  );
}

export function SectorFilter({
  sectors,
  selected,
  onChange,
}: SectorFilterProps) {
  const labelId = useId();

  return (
    <div
      className="flex flex-col gap-1.25"
      role="group"
      aria-labelledby={labelId}
    >
      <div className="flex items-end justify-between">
        <span className="text-base leading-6 text-black">Sectors</span>
        <Button
          type="button"
          variant="ghost"
          onClick={() => onChange(null)}
          className={`h-auto p-0 text-[0.625rem] font-normal leading-4 text-black hover:bg-transparent hover:underline`}
        >
          Clear all
        </Button>
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-7.5 px-3 py-2.5">
        {sectors.map((sector) => (
          <SectorTreeItem
            key={sector.id}
            sector={sector}
            selected={selected}
            onChange={onChange}
            depth={0}
          />
        ))}
      </ul>
    </div>
  );
}
