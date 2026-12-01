"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { LoaderCircle, Upload } from "lucide-react";
import { ActionButton } from "@/components/shared-components/ActionButton";
import {
  FilterSelect,
  type FilterOption,
} from "@/components/shared-components/FilterSelect";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { ProfileCard } from "@/components/shared-components/ProfileCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getRootSectors,
  getSectorChildren,
  ROOT_SECTORS_QUERY_KEY,
  uploadRiskRaster,
} from "@/lib/api/risk-rasters";
import type { sector } from "@/lib/api/types/risk-rasters";
import { HISTORICAL_CUTOFF_YEAR, SCENARIO_OPTIONS } from "@/lib/risk-map-data";
import { RoleGate } from "@/components/shared-components/role-gate";
import {useLocale} from "@/components/shared-components/locale-provider";
import { useCurrentUser } from "@/hooks/use-current-user";

const TEMPORAL_RESOLUTIONS: FilterOption[] = [
  { value: "yearly", label: "Annual" },
  { value: "monthly", label: "Monthly" },
];

const fieldClassName =
  "h-10 rounded-2xl border-gray-500 bg-gray-50 text-sm text-gray-950 shadow-none focus-visible:border-emerald-600 focus-visible:ring-2 focus-visible:ring-emerald-600";

function RiskUploadContent() {
  const {t, locale} = useLocale();
  const { data: user } = useCurrentUser();
  const isAdminUploader = user?.role === "admin";
  const [selectedPath, setSelectedPath] = useState<sector[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [year, setYear] = useState("");
  const [scenario, setScenario] = useState("");
  const [temporalResolution, setTemporalResolution] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const isHistoricalYear = year !== "" && Number(year) <= HISTORICAL_CUTOFF_YEAR;

  const rootSectorsQuery = useQuery({
    queryKey: ROOT_SECTORS_QUERY_KEY,
    queryFn: ({ signal }) => getRootSectors(signal),
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const childrenQueries = useQueries({
    queries: selectedPath.map((selected) => ({
      queryKey: ["risk-upload", "sector-children", selected.id],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getSectorChildren(selected.id, signal),
    })),
  });

  const rootSectors = rootSectorsQuery.data?.sectors ?? [];
  const rootOptions: FilterOption[] = rootSectors.map((item) => ({
    value: String(item.id),
    label: locale === "ar" ? item.name_ar : locale === "fr" ? item.name_fr :
      item.name_en.split(" ")[1] === "hierarchy"
        ? item.name_en.split(" ")[0]
        : item.name_en.split(" ")[0] + " " + item.name_en.split(" ")[1],
  }));
  const lastSelected = selectedPath[selectedPath.length - 1];
  const lastChildrenQuery = childrenQueries[childrenQueries.length - 1];
  const selectedLeaf =
    selectedPath.length > 1 &&
    lastChildrenQuery?.data !== undefined &&
    lastChildrenQuery.data.children.length === 0;

  const handleRootChange = (value: string) => {
    const selected = rootSectors.find((item) => String(item.id) === value);
    setSelectedPath(selected ? [selected] : []);
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleChildChange = (parentIndex: number, value: string) => {
    const children = childrenQueries[parentIndex]?.data?.children ?? [];
    const selected = children.find((item) => String(item.id) === value);

    setSelectedPath((current) =>
      selected
        ? [...current.slice(0, parentIndex + 1), selected]
        : current.slice(0, parentIndex + 1),
    );
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleFileChange = (nextFile: File | undefined) => {
    setSuccessMessage(null);
    setErrorMessage(null);
    setFileError(null);

    if (!nextFile) {
      setFile(null);
      return;
    }

    if (!/\.tiff?$/i.test(nextFile.name)) {
      setFile(null);
      setFileError("Choose a GeoTIFF file with a .tif or .tiff extension.");
      return;
    }

    setFile(nextFile);
  };

  const handleYearChange = (value: string) => {
    setYear(value);
    setScenario(
      value !== "" && Number(value) <= HISTORICAL_CUTOFF_YEAR
        ? "historical"
        : "",
    );
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!file) {
      setFileError("Choose a GeoTIFF file before uploading.");
      return;
    }

    if (!selectedLeaf || !selectedPath[0] || !lastSelected) {
      setErrorMessage("Choose a sector and continue to its final subsector.");
      return;
    }

    if (!temporalResolution) {
      setErrorMessage("Choose a temporal resolution.");
      return;
    }

    if (!isHistoricalYear && !scenario.trim()) {
      setErrorMessage("Choose a scenario.");
      return;
    }

    if (!Number.isSafeInteger(Number(year)) || Number(year) < 1) {
      setErrorMessage("Enter a valid year.");
      return;
    }

    setIsUploading(true);
    try {
      const response = await uploadRiskRaster({
        file,
        sector_id: selectedPath[0].id,
        subsector_id: lastSelected.id,
        sector: selectedPath[0].code,
        sector_name_ar: selectedPath[0].name_ar,
        sector_name_en: selectedPath[0].name_en,
        subsector: lastSelected.code,
        subsector_name_ar: lastSelected.name_ar,
        subsector_name_en: lastSelected.name_en,
        year: Number(year),
        scenario: isHistoricalYear ? "historical" : scenario.trim(),
        temporal_resolution: temporalResolution,
      });

      setSuccessMessage(
        response.status === "pending_approval"
          ? t("Upload submitted for approval. It will be added after a super admin approves it.")
          : response.message || t("Risk raster uploaded and published."),
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "The GeoTIFF upload failed.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
      <PageHeader
        title="RISK DATA UPLOAD"
        subtitle={isAdminUploader
          ? "Admin submissions require super admin approval before they are added to the database or shown on the map."
          : "Upload a GeoTIFF risk layer and provide its sector and climate metadata."}
      />

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-7">
        <ProfileCard
          variant="info"
          title="GeoTIFF file"
          description="Select a raster file in .tif or .tiff format."
          className="gap-4 px-5 py-6 sm:px-8"
          titleClassName="font-medium"
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="risk-file" className="text-sm text-gray-950">
              {t("Raster file")}
            </Label>
            <Input
              id="risk-file"
              type="file"
              accept=".tif,.tiff,image/tiff"
              required
              disabled={isUploading}
              className={`${fieldClassName} h-auto min-h-12 cursor-pointer py-2 file:mr-3 file:cursor-pointer`}
              onChange={(event) =>
                handleFileChange(event.currentTarget.files?.[0])
              }
            />
            {file && (
              <p className="text-xs text-gray-600">
                {t("Selected: {file} ({size} MB)", {file: file.name, size: (file.size / (1024 * 1024)).toFixed(2)})}
              </p>
            )}
            {fileError && (
              <p className="text-sm text-red-700" role="alert">
                {fileError}
              </p>
            )}
          </div>
        </ProfileCard>

        <ProfileCard
          variant="info"
          title="Sector and subsector"
          description="Choose the sector, then select each level until you reach the final subsector."
          className="gap-4 px-5 py-6 sm:px-8"
          titleClassName="font-medium"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label className="text-sm text-gray-950">{t("Sector")}</Label>
              <FilterSelect
                id="sector"
                label="Choose a sector"
                options={rootOptions}
                value={selectedPath[0] ? String(selectedPath[0].id) : ""}
                disabled={
                  isUploading ||
                  rootSectorsQuery.isPending ||
                  rootSectorsQuery.isError
                }
                onValueChange={(_, value) => handleRootChange(value)}
              />
            </div>

            {selectedPath.map((parent, index) => {
              const childrenQuery = childrenQueries[index];
              const children = childrenQuery?.data?.children ?? [];
              if (
                !childrenQuery ||
                (!childrenQuery.isPending &&
                  !childrenQuery.isError &&
                  children.length === 0)
              ) {
                return null;
              }

              const options: FilterOption[] = children.map((child) => ({
                value: String(child.id),
                label: locale === "ar" ? child.name_ar : locale === "fr" ? child.name_fr : child.name_en,
              }));
              const label =
                index === 0 ? t("Subsector") : t("Subsector level {level}", {level: index + 1});

              return (
                <div key={parent.id} className="flex flex-col gap-2">
                  <Label className="text-sm text-gray-950">{label}</Label>
                  <FilterSelect
                    id={`subsector-${index + 1}`}
                    label={`Choose ${label.toLowerCase()}`}
                    options={options}
                    value={
                      selectedPath[index + 1]
                        ? String(selectedPath[index + 1].id)
                        : ""
                    }
                    disabled={
                      isUploading ||
                      childrenQuery.isPending ||
                      childrenQuery.isError
                    }
                    onValueChange={(_, value) =>
                      handleChildChange(index, value)
                    }
                  />
                  {childrenQuery.isPending && (
                    <p className="text-xs text-gray-600">
                      {t("Loading subsectors...")}
                    </p>
                  )}
                  {childrenQuery.isError && (
                    <div className="text-xs text-red-700" role="alert">
                      <p>{t(childrenQuery.error.message)}</p>
                      <button
                        type="button"
                        className="mt-1 underline"
                        onClick={() => void childrenQuery.refetch()}
                      >
                        {t("Retry loading subsectors")}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {rootSectorsQuery.isPending && (
            <p className="text-sm text-gray-600">{t("Loading sectors...")}</p>
          )}
          {rootSectorsQuery.isError && (
            <div className="text-sm text-red-700" role="alert">
              <p>{t(rootSectorsQuery.error.message)}</p>
              <button
                type="button"
                className="mt-1 underline"
                onClick={() => void rootSectorsQuery.refetch()}
              >
                {t("Retry loading sectors")}
              </button>
            </div>
          )}
          {selectedLeaf && lastSelected && (
            <p className="text-sm text-emerald-800" role="status">
              {t("Final subsector selected: {name}", {name: locale === "ar" ? lastSelected.name_ar : locale === "fr" ? lastSelected.name_fr : lastSelected.name_en})}
            </p>
          )}
        </ProfileCard>

        <ProfileCard
          variant="info"
          title="Risk layer metadata"
          description="Complete the metadata required to register this raster."
          className="gap-4 px-5 py-6 sm:px-8"
          titleClassName="font-medium"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="year" className="text-sm text-gray-950">
                {t("Year")}
              </Label>
              <Input
                id="year"
                type="number"
                min="1"
                step="1"
                required
                value={year}
                disabled={isUploading}
                onChange={(event) =>
                  handleYearChange(event.currentTarget.value)
                }
                className={fieldClassName}
              />
            </div>
            {isHistoricalYear ? (
              <div className="flex flex-col gap-2">
                <Label className="text-sm text-gray-950">{t("Scenario")}</Label>
                <p
                  className="flex h-10 items-center rounded-2xl border border-gray-500 bg-gray-100 px-3 text-sm text-gray-600"
                  role="status"
                >
                  {t("Historical (not applicable)")}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Label className="text-sm text-gray-950">{t("Scenario")}</Label>
                <FilterSelect
                  id="scenario"
                  label="Choose a scenario"
                  options={SCENARIO_OPTIONS}
                  value={scenario}
                  disabled={isUploading}
                  onValueChange={(_, value) => {
                    setScenario(value);
                    setErrorMessage(null);
                    setSuccessMessage(null);
                  }}
                />
              </div>
            )}
            <div className="flex flex-col gap-2">
              <Label className="text-sm text-gray-950">
                {t("Temporal resolution")}
              </Label>
              <FilterSelect
                id="temporal-resolution"
                label="Choose temporal resolution"
                options={TEMPORAL_RESOLUTIONS}
                value={temporalResolution}
                disabled={isUploading}
                onValueChange={(_, value) => setTemporalResolution(value)}
              />
            </div>
          </div>
        </ProfileCard>

        {(errorMessage || successMessage) && (
          <div
            className={
              errorMessage
                ? "rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
                : "rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            }
            role={errorMessage ? "alert" : "status"}
          >
            {t(errorMessage ?? successMessage ?? "")}
          </div>
        )}

        <div className="flex justify-end">
          <ActionButton
            type="submit"
            icon={isUploading ? LoaderCircle : Upload}
            disabled={isUploading || !selectedLeaf}
            className={isUploading ? "[&_svg]:animate-spin" : undefined}
          >
            {isUploading ? "Uploading..." : "Upload risk layer"}
          </ActionButton>
        </div>
      </form>
    </main>
  );
}

export default function RiskUploadPage() {
  return <RoleGate allow="upload"><RiskUploadContent /></RoleGate>;
}
