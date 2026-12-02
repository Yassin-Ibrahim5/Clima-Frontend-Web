"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { getSectorChildren } from "@/lib/api/risk-rasters";
import type { SectorOption } from "@/lib/risk-map-data";
import { useLocale } from "@/components/shared-components/locale-provider";

const chipClass =
  "min-h-10 min-w-0 w-full justify-start rounded-xl border border-gray-500 bg-gray-50 px-3 py-2 text-sm font-normal leading-5 whitespace-normal text-gray-950 shadow-none hover:bg-gray-50 hover:text-gray-950 aria-pressed:border-emerald-700 aria-pressed:bg-emerald-600 aria-pressed:text-white aria-pressed:hover:bg-emerald-600 data-[state=on]:bg-emerald-600 data-[state=on]:text-white data-pressed:bg-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

interface SectorFilterProps {
  sectors: SectorOption[];
  selected: string | null;
  onChange: (selected: SectorOption | null) => void;
}

function toSectorOption(
  child: { id: number; code: string; name_en: string },
  parent: SectorOption,
): SectorOption {
  return {
    id: child.code,
    label: child.name_en,
    apiId: child.id,
    rootApiId: parent.rootApiId ?? parent.apiId,
    ancestors: [...(parent.ancestors ?? []), { id: parent.id, label: parent.label }],
  };
}

// Same query key as your original, so cached children are reused.
function useSectorChildren(parent: SectorOption | undefined) {
  return useQuery({
    queryKey: ["risk-map", "sector-children", parent?.apiId],
    queryFn: ({ signal }) => {
      if (parent?.apiId === undefined) {
        throw new Error("This sector does not have an API id.");
      }
      return getSectorChildren(parent.apiId, signal);
    },
    enabled: parent?.apiId !== undefined,
    staleTime: Infinity,
  });
}

export function SectorFilter({
  sectors,
  selected,
  onChange,
}: SectorFilterProps) {
  const labelId = useId();
  const { t } = useLocale();
  const [path, setPath] = useState<SectorOption[]>([]);

  const current = path[path.length - 1];
  const currentChildren = useSectorChildren(current);

  // Leaf (e.g. Wheat): no children, so keep showing its siblings.
  const isLeaf =
    currentChildren.isSuccess && currentChildren.data.children.length === 0;

  // Which node's children are on screen right now (undefined = root sectors)
  const levelDepth = isLeaf ? path.length - 1 : path.length;
  const levelParent = levelDepth > 0 ? path[levelDepth - 1] : undefined;
  const levelQuery = useSectorChildren(levelParent);

  const localCoastalChildren: SectorOption[] =
    levelParent?.id === "coastal_infrastructure" && levelParent.apiId === undefined
      ? [
          { id: "mediterranean_sea", label: "Mediterranean Sea" },
          { id: "red_sea", label: "Red Sea" },
        ].map((child) => ({
          ...child,
          ancestors: [...(levelParent.ancestors ?? []), { id: levelParent.id, label: levelParent.label }],
        }))
      : [];
  const items: SectorOption[] =
    levelParent === undefined
      ? sectors
      : levelParent.id === "coastal_infrastructure" && levelParent.apiId === undefined
        ? localCoastalChildren
        : (levelQuery.data?.children.map((c) => toSectorOption(c, levelParent)) ?? []);

  const activeId = current?.id ?? selected;

  const goTo = (depth: number) => {
    const next = path.slice(0, depth);
    setPath(next);
    onChange(next[next.length - 1] ?? null);
  };

  const handlePick = (node: SectorOption) => {
    // Clicking the highlighted chip again deselects it
    if (path.length > 0 && node.id === activeId) {
      goTo(path.length - 1);
      return;
    }
    setPath([...path.slice(0, levelDepth), node]);
    onChange(node);
  };

  const showLoading = levelParent !== undefined && levelQuery.isPending;
  const showError = levelParent !== undefined && levelQuery.isError;

  return (
    <div className="flex flex-col gap-2" role="group" aria-labelledby={labelId}>
      <div className="flex items-end justify-between">
        <span id={labelId} className="text-sm leading-5 text-black">
          Sectors
        </span>
        <Button
          type="button"
          variant="ghost"
          onClick={() => goTo(0)}
          className="h-auto p-0 text-xs font-normal leading-5 text-black hover:bg-transparent hover:underline"
        >
          Clear all
        </Button>
      </div>

      {path.length > 0 && (
        <nav aria-label={t("Sector navigation")} className="text-sm text-gray-600">
          <ol className="flex flex-wrap items-center gap-x-1 gap-y-1">
            {path.map((sector, index) => (
              <li key={sector.id} className="flex items-center gap-1">
                {index > 0 && (
                  <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
                )}
                {index < path.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => goTo(index + 1)}
                    className="underline-offset-4 hover:underline"
                  >
                    {sector.label}
                  </button>
                ) : (
                  <span aria-current="location" className="font-medium text-gray-950">
                    {sector.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {showLoading && (
        <p className="rounded-xl border border-gray-400 bg-emerald-100 px-3 py-3 text-sm text-gray-700">
          Loading subsectors...
        </p>
      )}

      {showError && (
        <div
          className="rounded-xl border border-gray-400 bg-emerald-100 px-3 py-3 text-sm text-red-800"
          role="alert"
        >
          <p>{levelQuery.error.message}</p>
          <button
            type="button"
            onClick={() => void levelQuery.refetch()}
            className="mt-1 underline"
          >
            Retry loading subsectors
          </button>
        </div>
      )}

      {!showLoading && !showError && (
        <ul className="grid max-h-64 grid-cols-2 gap-x-3 gap-y-3 overflow-y-auto px-2 py-2">
          {items.map((node) => (
            <li key={node.id} className="min-w-0">
              <Toggle
                pressed={node.id === activeId}
                onPressedChange={() => handlePick(node)}
                className={chipClass}
              >
                {node.label}
              </Toggle>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
