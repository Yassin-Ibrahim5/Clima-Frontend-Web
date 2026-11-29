"use client";

import { PanelCard } from "@/components/shared-components/ChartCard";
import { cn } from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

export interface LegendItem {
  label: string;
  range: string;
  /** Tailwind background class for the swatch, e.g. "bg-teal-400". */
  swatchClass?: string;
  /** Or a raw CSS color, e.g. "#41B6C4" (use for data-driven legends). */
  swatchColor?: string;
  color?: string;
}

interface MapLegendProps {
  items: LegendItem[];
  title?: string;
}

export function MapLegend({
  items,
  title = "Climate Metric Legend",
}: MapLegendProps) {
  const {t} = useLocale();
  return (
    <PanelCard title={title} className="gap-5">
      <ul className="flex flex-col gap-5">
        {items.map((item) => (
          <li
            key={item.label}
            className="flex items-center justify-between gap-3 text-base leading-6 text-gray-950"
          >
            <span>
              {t(item.label)}: {item.range}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "h-5 w-6 shrink-0 rounded-full border border-black/10",
                item.swatchClass,
              )}
              style={
                item.swatchColor
                  ? { backgroundColor: item.swatchColor }
                  : undefined
              }
            />
          </li>
        ))}
      </ul>
    </PanelCard>
  );
}
