"use client";

import type { SectorOption } from "@/lib/risk-map-data";
import { FilterConfig } from "@/components/shared-components/FilterSelect";
import { FormEventHandler } from "react";
import { ProfileCard } from "@/components/shared-components/ProfileCard";
import { SectorFilter } from "@/components/risk-map-components/SectorFilter";
import { Separator } from "@/components/ui/separator";
import { FilterSelect } from "@/components/shared-components/FilterSelect";
import { ActionButton } from "@/components/shared-components/ActionButton";
import { RefreshCw } from "lucide-react";

interface FiltersPanelProps {
  sectors: SectorOption[];
  selectedSector: string | null;
  onSectorChange: (sector: SectorOption | null) => void;
  filters: FilterConfig[];
  values: Record<string, string | null>;
  onFilterChange: (id: string, value: string | null) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export function FiltersPanel({
  sectors,
  selectedSector,
  onSectorChange,
  filters,
  values,
  onFilterChange,
  onSubmit,
}: FiltersPanelProps) {
  return (
    <ProfileCard
      variant="info"
      title={"Filters"}
      className="gap-4 px-5 py-6 sm:px-6"
      titleClassName={`font-medium`}
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <SectorFilter
          sectors={sectors}
          selected={selectedSector}
          onChange={onSectorChange}
        />
        <Separator className="bg-gray-500" />
        <div className="grid grid-cols-1 gap-4 py-2.5 sm:grid-cols-2">
          {filters?.map((f) => (
            <FilterSelect
              key={f.id}
              id={f.id}
              label={f.label}
              options={f.options ?? []}
              disabled={f.disabled}
              value={values[f.id] ?? ""}
              onValueChange={onFilterChange}
              triggerClassName="text-sm"
            />
          ))}
        </div>
        <ActionButton
          type="submit"
          icon={RefreshCw}
          className={`w-full justify-center`}
        >
          Update
        </ActionButton>
      </form>
    </ProfileCard>
  );
}
