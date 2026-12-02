"use client";

import Image from "next/image";
import { Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/components/shared-components/locale-provider";

export type StructureSourceAttributes = Record<string, string | number | null>;

export interface StructureSummaryField {
  label: string;
  value: string;
}

export function StructureDataPopup({
  name,
  structureType,
  category,
  coordinates,
  summaryFields,
  sourceAttributes,
  photoUrl,
  expanded,
  onCollapse,
}: {
  name: string;
  structureType: string | null;
  category: string;
  coordinates: [number, number];
  summaryFields: StructureSummaryField[];
  sourceAttributes: StructureSourceAttributes;
  photoUrl: string | null;
  expanded: boolean;
  onCollapse: () => void;
}) {
  const { t, locale } = useLocale();
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="w-[290px] overflow-hidden rounded-xl text-gray-900">
      <div className="relative grid h-24 place-items-center overflow-hidden bg-slate-100">
        {photoUrl && !imageFailed ? (
          <Image
            src={photoUrl}
            alt={t("Photo of {name}", { name })}
            width={580}
            height={192}
            unoptimized
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="flex items-center gap-2 text-slate-500" role="img" aria-label={t("Photo not included in source file")}>
            <ImageIcon className="size-5" aria-hidden="true" />
            <span className="text-xs">{t("Photo not included in source file")}</span>
          </div>
        )}
      </div>

      <div className="space-y-3 p-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{t(category)}</p>
          <h3 className="mt-0.5 text-sm font-semibold leading-5">{name || t("Unnamed structure")}</h3>
          <p className="mt-0.5 text-xs text-gray-600">{structureType || t("Type not provided")}</p>
        </div>

        <p className="rounded-md bg-slate-50 px-2.5 py-2 text-xs leading-5 text-slate-700">
          {t("This point represents one structure record from the source file.")}
        </p>

        <dl className="space-y-1.5 text-xs">
          {summaryFields.map((field) => (
            <div key={field.label} className="flex items-start justify-between gap-3">
              <dt className="text-gray-600">{field.label}</dt>
              <dd className="text-right font-medium">{field.value}</dd>
            </div>
          ))}
          <div className="flex items-start justify-between gap-3">
            <dt className="text-gray-600">{t("Map point · lon, lat")}</dt>
            <dd className="text-right font-medium">
              {new Intl.NumberFormat(locale, { maximumFractionDigits: 5 }).format(coordinates[0])}, {new Intl.NumberFormat(locale, { maximumFractionDigits: 5 }).format(coordinates[1])}
            </dd>
          </div>
        </dl>

        <details className="border-t border-slate-200 pt-2 text-xs">
          <summary className="cursor-pointer font-medium text-slate-800">
            {t("All original data fields ({count})", { count: Object.keys(sourceAttributes).length })}
          </summary>
          <div className="mt-2 max-h-48 overflow-y-auto rounded-md bg-slate-50 p-2">
            <dl className="space-y-1.5">
              {Object.entries(sourceAttributes).map(([field, value]) => (
                <div key={field} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-slate-200/70 pb-1 last:border-0">
                  <dt className="break-all font-medium text-slate-600">{field}</dt>
                  <dd className="break-all text-right text-slate-900">{value == null ? "—" : String(value)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="mt-1.5 text-[10px] leading-4 text-slate-500">
            {t("Field names and values are preserved from the supplied data.")}
          </p>
        </details>

        {expanded && (
          <button
            type="button"
            className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            onClick={(event) => {
              event.stopPropagation();
              onCollapse();
            }}
          >
            {t("Collapse line to point")}
          </button>
        )}
      </div>
    </article>
  );
}
