"use client";

import Link from "next/link";
import { ArrowRight, Cloud, Map } from "lucide-react";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { RoleGate } from "@/components/shared-components/role-gate";
import {useLocale} from "@/components/shared-components/locale-provider";

const uploadOptions = [
  {
    title: "Climate Data",
    description:
      "Upload and import climate datasets, then review the variables and data before saving.",
    fileTypes: "NetCDF files (.nc, .nc4, .cdf)",
    href: "/netcdf-upload",
    icon: Cloud,
  },
  {
    title: "Risk Layer",
    description:
      "Upload a GeoTIFF risk raster and provide the sector, hazard, and climate metadata.",
    fileTypes: "GeoTIFF files (.tif, .tiff)",
    href: "/risk-upload",
    icon: Map,
  },
];

function UploadContent() {
  const {t} = useLocale();
  return (
    <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
      <PageHeader
        title="Upload Data"
        subtitle="Choose the type of data you want to upload."
      />

      <section
        aria-label={t("Choose an upload type")}
        className="mt-8 grid gap-5 md:grid-cols-2"
      >
        {uploadOptions.map(({ title, description, fileTypes, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex min-h-56 flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs transition hover:border-emerald-600 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <span className="mb-5 grid size-12 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <span className="text-xl font-semibold text-gray-950">{t(title)}</span>
            <span className="mt-2 text-sm leading-6 text-gray-600">
              {t(description)}
            </span>
            <span className="mt-4 text-xs font-medium text-gray-500">
              {fileTypes}
            </span>
            <span className="mt-auto flex items-center gap-2 pt-6 text-sm font-semibold text-emerald-700">
              Choose upload
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-1"
              />
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}

export default function UploadPage() {
  return <RoleGate allow="upload"><UploadContent /></RoleGate>;
}
