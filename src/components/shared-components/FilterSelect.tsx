"use client";
import {useMemo} from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {useLocale} from "@/components/shared-components/locale-provider";

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  id: string;
  label: string;
  options?: FilterOption[];
  disabled?: boolean;
}

interface FilterSelectProps extends FilterConfig {
  value: string;
  onValueChange: (id: string, value: string) => void;
  /** Overrides for the trigger (e.g. a different background or text size). */
  triggerClassName?: string;
  /** Overrides the dropdown popup width without changing the trigger width. */
  contentClassName?: string;
}

export function FilterSelect({
  id,
  label,
  options = [],
  disabled,
  value,
  onValueChange,
  triggerClassName,
  contentClassName,
}: FilterSelectProps) {
  const {t} = useLocale();
  const optionsSignature = JSON.stringify(options.map(({value, label}) => [value, label]));
  const selectItems = useMemo(
    () => (JSON.parse(optionsSignature) as Array<[string, string]>).map(([value, label]) => ({value, label: t(label)})),
    [optionsSignature, t],
  );
  return (
    <Select
      name={id}
      items={selectItems}
      disabled={disabled}
      // Base UI uses `null` for "nothing selected" and may emit `null` on change.
      value={value || null}
      onValueChange={(v: string | null) => onValueChange(id, v ?? "")}
    >
      <SelectTrigger
        aria-label={t(label)}
        className={cn(
          "h-10 w-full rounded-2xl border-gray-500 bg-gray-50 px-3 py-2 text-xs text-gray-950 shadow-none focus-visible:border-gray-500 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 data-[size=default]:h-10 data-placeholder:text-gray-950 dark:bg-background dark:text-foreground dark:hover:bg-background",
          triggerClassName,
        )}
      >
        <SelectValue placeholder={t(label)} />
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {t(opt.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
