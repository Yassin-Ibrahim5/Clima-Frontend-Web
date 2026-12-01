"use client";

import { useState, useRef, useCallback, type DragEvent } from "react";
import { uploadNetcdf, importNetcdf } from "@/lib/api/netcdf";
import type {
  UploadNetcdfResponse,
  ImportNetcdfOptions,
  ImportNetcdfDraftRow,
  ImportNetcdfRowEdit,
  ImportNetcdfFileResult,
  ImportNetcdfVariableResult,
} from "@/lib/api/types";
import { Check, Upload, Loader2, AlertTriangle, Info, FileWarning, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { RoleGate } from "@/components/shared-components/role-gate";
import {useLocale} from "@/components/shared-components/locale-provider";
import { useCurrentUser } from "@/hooks/use-current-user";

/* ── label maps ────────────────────────────────────────────────────── */
const TARGETS: Record<string, string> = {
  future: "Future (Scenario)",
  historical: "Historical",
};
const AGG: Record<string, string> = { mean: "Mean", sum: "Sum" };
const RES: Record<string, string> = { monthly: "Monthly", daily: "Daily", hourly: "Hourly" };
const REVIEW_PAGE_SIZE = 100;
const EDITABLE_FIELDS = new Set(["year", "month", "day", "hour", "value"]);

const fmt = (n: number) => n.toLocaleString("en-US");
const fieldLabel = (field: string) => field.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const daysInMonth = (year: number, month: number, calendar = "standard") => {
  const name = calendar.toLowerCase();
  if (name === "360_day") return 30;
  if (["noleap", "365_day"].includes(name)) return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (["all_leap", "366_day"].includes(name)) return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
};
const isValidReviewRow = (values: ImportNetcdfDraftRow, resolution: string | undefined, calendar?: string) => {
  const year = values.year;
  const month = values.month;
  const value = values.value;
  if (typeof year !== "number" || !Number.isInteger(year) || year < 1) return false;
  if (typeof month !== "number" || !Number.isInteger(month) || month < 1 || month > 12) return false;
  if (typeof value !== "number" || !Number.isFinite(value)) return false;
  if (resolution !== "daily" && resolution !== "hourly") return true;
  const day = values.day;
  if (typeof day !== "number" || !Number.isInteger(day) || day < 1) return false;
  if (day > daysInMonth(year, month, calendar)) return false;
  if (resolution === "hourly") {
    const hour = values.hour;
    return typeof hour === "number" && Number.isInteger(hour) && hour >= 0 && hour <= 23;
  }
  return true;
};
const isValidReviewCell = (field: string, values: ImportNetcdfDraftRow, resolution: string | undefined, calendar?: string) => {
  const value = values[field];
  if (field === "year") return typeof value === "number" && Number.isInteger(value) && value >= 1;
  if (field === "month") return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 12;
  if (field === "value") return typeof value === "number" && Number.isFinite(value);
  if (field === "day" && (resolution === "daily" || resolution === "hourly")) {
    const year = values.year;
    const month = values.month;
    if (typeof year !== "number" || !Number.isInteger(year) || year < 1) return false;
    if (typeof month !== "number" || !Number.isInteger(month) || month < 1 || month > 12) return false;
    const day = value;
    if (typeof day !== "number" || !Number.isInteger(day) || day < 1) return false;
    return day <= daysInMonth(year, month, calendar);
  }
  if (field === "hour" && resolution === "hourly") {
    return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 23;
  }
  return true;
};

type ReviewRow = { id: number; values: ImportNetcdfDraftRow; originalValues: ImportNetcdfDraftRow };
type PreviewOverrides = Partial<{ target: string; resolution: string; replace: boolean }>;

/* ── step logic ────────────────────────────────────────────────────── */
type Stage = "upload" | "review" | "done";

const STEP_LABELS = ["Upload", "Review", "Import"] as const;

function Stepper({ current, finalLabel }: { current: number; finalLabel: string }) {
  const {t} = useLocale();
  const labels = ["Upload", "Review", finalLabel];
  return (
    <ol className="flex items-center mb-6" aria-label={t("Import steps")}>
      {labels.map((label, i) => {
        const stepNum = i + 1;
        const isDone = stepNum < current;
        const isNow = stepNum === current;
        return (
          <li key={label} className="flex-1 flex flex-col items-center gap-1.5 relative text-center text-sm">
            {/* connector line */}
            <span
              className={`absolute top-3.5 inset-x-0 h-0.5 -z-0 ${
                i === 0 ? "left-1/2" : i === STEP_LABELS.length - 1 ? "right-1/2 w-1/2" : ""
              } ${isDone ? "bg-emerald-600" : "bg-gray-200"}`}
              aria-hidden
            />
            {/* dot */}
            <span
              className={`relative z-10 grid place-items-center size-7 rounded-full text-xs font-semibold border-2 ${
                isDone
                  ? "bg-emerald-600 border-emerald-600 text-white"
                  : isNow
                    ? "bg-white border-emerald-600 text-emerald-600"
                    : "bg-white border-gray-200 text-gray-400"
              }`}
            >
              {isDone ? <Check className="size-3.5" /> : stepNum}
            </span>
            <span className={isDone || isNow ? "font-semibold text-gray-900" : "text-gray-400"}>
              {t(label)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ── main page ─────────────────────────────────────────────────────── */
function NetcdfUploadContent() {
  const {t} = useLocale();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // state
  const [stage, setStage] = useState<Stage>("upload");
  const [uploadData, setUploadData] = useState<UploadNetcdfResponse | null>(null);
  const [previewResult, setPreviewResult] = useState<ImportNetcdfFileResult | null>(null);
  const [doneResult, setDoneResult] = useState<ImportNetcdfFileResult | null>(null);
  const [draftRows, setDraftRows] = useState<ReviewRow[]>([]);
  const [previewRowCount, setPreviewRowCount] = useState(0);
  const [reviewPage, setReviewPage] = useState(0);

  const [busyText, setBusyText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // import options
  const [optTarget, setOptTarget] = useState("");
  const [optRes, setOptRes] = useState("auto");
  const [optSource, setOptSource] = useState("");
  const [optMode, setOptMode] = useState("");
  const [optReplace, setOptReplace] = useState(true);
  const [optDelete, setOptDelete] = useState(false);

  /* ── helpers ─────────────────────────────────────────────────────── */
  const buildOptions = useCallback((filename: string, overrides: PreviewOverrides = {}) => {
    const target = overrides.target ?? optTarget;
    const resolution = overrides.resolution ?? optRes;
    const replace = overrides.replace ?? optReplace;
    const o: { filename: string } & ImportNetcdfOptions = {
      filename,
      replace,
    };
    if (target) o.target = target as "historical" | "future";
    if (resolution !== "auto") o.resolution = resolution as "monthly" | "daily" | "hourly";
    if (target === "historical") {
      if (optSource.trim()) o.source = optSource.trim();
      if (optMode.trim()) o.data_mode = optMode.trim();
    }
    return o;
  }, [optTarget, optRes, optSource, optMode, optReplace]);

  const { data: user } = useCurrentUser();
  const isAdminUploader = user?.role === "admin";
  const finalStepLabel = isAdminUploader ? "Submit for approval" : "Import";
  const currentStep = stage === "upload" ? 1 : stage === "review" ? 2 : 3;
  const hasInvalidRows = draftRows.some(({ values }) => !isValidReviewRow(values, previewResult?.resolution, previewResult?.calendar));

  /* ── 2) preview ─────────────────────────────────────────────────── */
  const runPreviewWith = useCallback(async (data: UploadNetcdfResponse) => {
    setPreviewResult(null);
    setDraftRows([]);
    setPreviewRowCount(0);
    setReviewPage(0);
    setBusyText(t("Preparing row preview…"));
    try {
      const body = {
        ...buildOptions(data.filename),
        dry_run: true as const,
        include_rows: true as const,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (r) {
        setPreviewResult(r);
        const rows = r.preview_rows || [];
        setDraftRows(rows.map((values, index) => ({ id: index + 1, values, originalValues: { ...values } })));
        setPreviewRowCount(r.preview_row_count ?? rows.length);
      } else {
        setErrorText(t("No preview results returned"));
      }
    } catch (e) {
      setErrorText(e instanceof Error ? t(e.message) : t("File analysis failed"));
    } finally {
      setBusyText(null);
    }
  }, [buildOptions, t]);

  /* ── 1) upload ──────────────────────────────────────────────────── */
  const handleFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setErrorText(null);
    setBusyText(t("Uploading file…"));
    try {
      const data = await uploadNetcdf(file);
      setUploadData(data);
      setStage("review");
      setBusyText(null);
      // auto-preview
      await runPreviewWith(data);
    } catch (e) {
      setBusyText(null);
      setErrorText(e instanceof Error ? t(e.message) : t("File upload failed"));
    }
  }, [runPreviewWith, t]);

  const runPreview = async (overrides: PreviewOverrides = {}) => {
    if (!uploadData) return;
    setErrorText(null);
    setBusyText(t("Preparing row preview…"));
    setPreviewResult(null);
    setDraftRows([]);
    setPreviewRowCount(0);
    setReviewPage(0);
    try {
      const body = {
        ...buildOptions(uploadData.filename, overrides),
        dry_run: true as const,
        include_rows: true as const,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (r) {
        setPreviewResult(r);
        const rows = r.preview_rows || [];
        setDraftRows(rows.map((values, index) => ({ id: index + 1, values, originalValues: { ...values } })));
        setPreviewRowCount(r.preview_row_count ?? rows.length);
      }
      else setErrorText(t("No preview results returned"));
    } catch (e) {
      setErrorText(e instanceof Error ? t(e.message) : t("File analysis failed"));
    } finally {
      setBusyText(null);
    }
  };

  /* ── 3) import ──────────────────────────────────────────────────── */
  const doImport = async () => {
    if (!uploadData) return;
    if (!draftRows.length) return;
    const activeRowIds = new Set(draftRows.map(({ id }) => id));
    const deletedRowIds = Array.from({ length: previewRowCount }, (_, index) => index + 1)
      .filter((id) => !activeRowIds.has(id));
    const rowEdits: ImportNetcdfRowEdit[] = draftRows.flatMap(({ id, values, originalValues }) => {
      const changes: ImportNetcdfRowEdit["changes"] = {};
      for (const field of ["year", "month", "day", "hour", "value"] as const) {
        if (values[field] !== originalValues[field]) {
          changes[field] = typeof values[field] === "number" ? values[field] as number : null;
        }
      }
      return Object.keys(changes).length
        ? [{ id, variable: String(values.variable || ""), changes }]
        : [];
    });
    setErrorText(null);
    const actionLabel = isAdminUploader ? t("Submitting for approval…") : t("Importing…");
    setBusyText(actionLabel);
    try {
      const body = {
        ...buildOptions(uploadData.filename),
        row_edits: rowEdits,
        deleted_row_ids: deletedRowIds,
        delete_after: optDelete,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (!r) throw new Error(t("Import failed"));
      if (r.status === "error") throw new Error(t(r.error || "Import failed"));
      setDoneResult(r);
      setStage("done");
    } catch (e) {
      setErrorText(e instanceof Error ? t(e.message) : t("Import failed"));
    } finally {
      setBusyText(null);
    }
  };

  /* ── reset ──────────────────────────────────────────────────────── */
  const reset = () => {
    setStage("upload");
    setUploadData(null);
    setPreviewResult(null);
    setDoneResult(null);
    setDraftRows([]);
    setPreviewRowCount(0);
    setReviewPage(0);
    setErrorText(null);
    setBusyText(null);
    setOptTarget("");
    setOptRes("auto");
    setOptSource("");
    setOptMode("");
    setOptReplace(true);
    setOptDelete(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /* ── drag & drop ────────────────────────────────────────────────── */
  const onDragOver = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };
  const onDragLeave = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  /* ── render ─────────────────────────────────────────────────────── */
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 py-8 pb-16 font-sans">
      <h1 className="text-3xl font-semibold leading-tight text-gray-900 mb-1.5">
        {t("Climate Data Import")}
      </h1>
      <p className="text-gray-500 mb-7">
        {t(isAdminUploader
          ? "Upload a NetCDF file, review the rows, and submit them for super admin approval."
          : "Upload a NetCDF file, review what will be saved, then confirm the import.")}
      </p>

      <Stepper current={currentStep} finalLabel={finalStepLabel} />

      {busyText && (
        <div className="flex items-center gap-2.5 text-gray-500 py-1.5 mb-3">
          <Loader2 className="size-[18px] animate-spin text-emerald-600" />
          {t(busyText)}
        </div>
      )}
      {errorText && (
        <div className="rounded-lg px-3.5 py-2.5 mb-3 text-sm bg-red-50 text-red-700 border border-red-200">
          {t(errorText)}
        </div>
      )}

      {/* ── Stage 1: Upload ──────────────────────────────────────── */}
      {stage === "upload" && (
        <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
          <label
            className={`block border-2 border-dashed rounded-xl p-11 text-center cursor-pointer transition-colors ${
              dragOver
                ? "border-emerald-600 bg-emerald-50 text-gray-900"
                : "border-gray-200 text-gray-500 hover:border-emerald-600 hover:bg-emerald-50 hover:text-gray-900"
            }`}
            onDragOver={onDragOver}
            onDragEnter={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            <input
              type="file"
              ref={fileInputRef}
              accept=".nc,.nc4,.cdf"
              className="sr-only"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <Upload className="mx-auto size-8 mb-3 text-gray-400" />
            <strong className="block text-gray-900 text-base mb-1">
              {t("Drag a NetCDF file here or click to browse")}
            </strong>
            <span className="inline-block text-sm">
              .nc &nbsp; .nc4 &nbsp; .cdf
            </span>
          </label>
        </section>
      )}

      {/* ── Stage 2: Review ──────────────────────────────────────── */}
      {stage === "review" && uploadData && (
        <>
          {/* File header card */}
          <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
            <div className="flex justify-between items-start flex-wrap gap-3">
              <div>
                <div className="font-semibold break-all">
                  {uploadData.original_filename || uploadData.filename}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {uploadData.variables.map((v) => (
                    <span
                      key={v}
                      className="bg-emerald-50 text-emerald-800 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    >
                      {v}
                    </span>
                  ))}
                  {Object.entries(uploadData.dimensions).map(([k, v]) => (
                    <span
                      key={k}
                      className="bg-gray-100 text-gray-500 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    >
                      {k}: {v}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={reset}
                className="text-sm border border-gray-200 rounded-lg px-4 py-2 hover:bg-gray-50 transition-colors"
              >
              {t("Upload another file")}
              </button>
            </div>
          </section>

          {/* Preview card */}
          <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
            <h2 className="text-lg font-semibold mb-3.5">{t("What will be imported")}</h2>

            {/* Preview body */}
            {!previewResult && !busyText && (
              <div className="flex items-center gap-2.5 text-gray-500 py-1.5">
                <Loader2 className="size-[18px] animate-spin text-emerald-600" />
                {t("Analyzing file…")}
              </div>
            )}
            {previewResult && previewResult.status === "error" && (
              <div className="rounded-lg px-3.5 py-2.5 text-sm bg-red-50 text-red-700">
                {t(previewResult.error || "Failed to analyze file")}
              </div>
            )}
            {previewResult && previewResult.status !== "error" && (
              <>
                <PreviewBody result={previewResult} />
                <DraftRowsTable
                  rows={draftRows}
                  initialCount={previewRowCount}
                  resolution={previewResult.resolution}
                  calendar={previewResult.calendar}
                  page={reviewPage}
                  onPageChange={setReviewPage}
                  onRowsChange={setDraftRows}
                />
              </>
            )}

            {/* Import options */}
            <details className="mt-4.5 border-t border-gray-100 pt-3.5">
              <summary className="cursor-pointer font-medium text-gray-700 select-none">
                {t("Import options")}
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
                <label className="block text-sm text-gray-500">
                  {t("Data type")}
                  <select
                    value={optTarget}
                    onChange={(e) => {
                      const value = e.target.value;
                      setOptTarget(value);
                      runPreview({ target: value });
                    }}
                    className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                  >
                    <option value="">{t("Auto-detect (from file)")}</option>
                    <option value="future">{t("Future (Scenario)")}</option>
                    <option value="historical">{t("Historical")}</option>
                  </select>
                </label>
                <label className="block text-sm text-gray-500">
                  {t("Temporal resolution")}
                  <select
                    value={optRes}
                    onChange={(e) => {
                      const value = e.target.value;
                      setOptRes(value);
                      runPreview({ resolution: value });
                    }}
                    className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                  >
                    <option value="auto">{t("Auto-detect (from file)")}</option>
                    <option value="monthly">{t("Monthly")}</option>
                    <option value="daily">{t("Daily (future only)")}</option>
                    <option value="hourly">{t("Hourly (future only)")}</option>
                  </select>
                </label>
              </div>
              {optTarget === "historical" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
                  <label className="block text-sm text-gray-500">
                    {t("Source")}
                    <input
                      type="text"
                      placeholder={t("e.g. ERA5")}
                      value={optSource}
                      onChange={(e) => setOptSource(e.target.value)}
                      onBlur={() => runPreview()}
                      className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                    />
                  </label>
                  <label className="block text-sm text-gray-500">
                    {t("Data mode")}
                    <input
                      type="text"
                      placeholder={t("e.g. reanalysis")}
                      value={optMode}
                      onChange={(e) => setOptMode(e.target.value)}
                      onBlur={() => runPreview()}
                      className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                    />
                  </label>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 mt-3.5">
                <label className="flex items-center gap-2 text-sm text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optReplace}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setOptReplace(checked);
                      runPreview({ replace: checked });
                    }}
                    className="accent-emerald-600"
                  />
                  {t("Replace existing data for the same variable and period")}
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optDelete}
                    onChange={(e) => setOptDelete(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  {t("Delete file from server after import")}
                </label>
              </div>
            </details>

            {/* Import button */}
            <div className="flex flex-wrap gap-2.5 mt-5">
              <button
                type="button"
                disabled={!previewResult || !(previewResult.variables?.length) || !draftRows.length || hasInvalidRows || !!busyText}
                onClick={doImport}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
              >
                {busyText === t("Importing…") || busyText === t("Submitting for approval…")
                  ? busyText
                  : isAdminUploader
                    ? t("Submit {count} rows for approval", {count: fmt(draftRows.length)})
                    : t("Import {count} rows to database", {count: fmt(draftRows.length)})}
              </button>
              {hasInvalidRows && (
                <span className="self-center text-sm text-amber-700">
                  {t("Correct the highlighted date, hour, and value cells before importing.")}
                </span>
              )}
            </div>
          </section>
        </>
      )}

      {/* ── Stage 3: Done ────────────────────────────────────────── */}
      {stage === "done" && doneResult && (
        <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
          {doneResult.status === "pending_approval" ? (
            <>
              <h2 className="text-lg font-semibold mb-3">{t("Submitted for approval")}</h2>
              <p className="text-sm text-gray-700 mb-3">
                {t("Your climate data is waiting for a super admin to approve it before it is added to the database.")}
              </p>
              <p className="text-sm text-gray-500">{uploadData?.original_filename}</p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold mb-3">{t("Import complete")}</h2>
              <div className="text-4xl font-semibold tabular-nums leading-tight mb-2">
                {fmt(doneResult.rows_processed)} <span className="text-base font-normal text-gray-500">{t("rows")}</span>
              </div>
              <p className="text-sm text-gray-700 mb-3">
                {doneResult.variables?.map((v) => v.code).join(", ")} ·{" "}
                {doneResult.years?.[0]}
                {doneResult.years?.length > 1 ? ` – ${doneResult.years[doneResult.years.length - 1]}` : ""}
              </p>
            </>
          )}

          {/* warnings / notes */}
          {Object.entries(doneResult.governorates_without_data || {}).map(([code, govs]) => (
            <Note key={code} variant="warn">
              {t("No data for variable {code} in: {governorates}", {code, governorates: (govs as string[]).join(", ")})}
            </Note>
          ))}
          {doneResult.incomplete_periods_dropped > 0 && (
            <Note variant="info">
              {t("{count} incomplete periods were dropped.", {count: fmt(doneResult.incomplete_periods_dropped)})}
            </Note>
          )}
          {doneResult.status !== "pending_approval" && optDelete && <Note variant="info">{t("File deleted from server.")}</Note>}

          <div className="mt-5">
            <button
              type="button"
              onClick={reset}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
            >
              {t("Import another file")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function DraftRowsTable({
  rows,
  initialCount,
  resolution,
  calendar,
  page,
  onPageChange,
  onRowsChange,
}: {
  rows: ReviewRow[];
  initialCount: number;
  resolution: string;
  calendar: string;
  page: number;
  onPageChange: (page: number) => void;
  onRowsChange: React.Dispatch<React.SetStateAction<ReviewRow[]>>;
}) {
  const {t} = useLocale();
  const pageCount = Math.max(1, Math.ceil(rows.length / REVIEW_PAGE_SIZE));
  const start = page * REVIEW_PAGE_SIZE;
  const visibleRows = rows.slice(start, start + REVIEW_PAGE_SIZE);
  const columns = rows[0] ? Object.keys(rows[0].values) : [];
  const removedCount = Math.max(0, initialCount - rows.length);

  const updateCell = (rowId: number, field: string, rawValue: string) => {
    const value = rawValue === "" ? null : Number(rawValue);
    onRowsChange((current) => current.map((row) =>
      row.id === rowId ? { ...row, values: { ...row.values, [field]: value } } : row,
    ));
  };

  const removeRow = (rowId: number) => {
    const remainingCount = rows.length - 1;
    onRowsChange((current) => current.filter((row) => row.id !== rowId));
    onPageChange(Math.min(page, Math.max(0, Math.ceil(remainingCount / REVIEW_PAGE_SIZE) - 1)));
  };

  return (
    <section className="mt-5 border-t border-gray-100 pt-4" aria-label={t("Rows to import")}>
      <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{t("Rows to import")}</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {t("Edit the available date, hour, and value fields, or remove a row before importing.")}
          </p>
        </div>
        <div className="text-sm text-gray-600 tabular-nums" aria-live="polite">
          {t("{selected} of {total} rows selected", {selected: fmt(rows.length), total: fmt(initialCount)})}
          {removedCount > 0 && <span className="text-amber-700"> · {t("{count} removed", {count: fmt(removedCount)})}</span>}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800">
          {t("No rows are selected. Keep at least one row to continue.")}
        </div>
      ) : (
        <>
          <div className="overflow-auto max-h-[520px] rounded-lg border border-gray-200">
            <table className="min-w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-gray-50 text-gray-600">
                <tr>
                  <th className="sticky left-0 bg-gray-50 px-2.5 py-2 text-start font-semibold border-b border-gray-200">#</th>
                  {columns.map((column) => (
                    <th key={column} className="px-2.5 py-2 text-start font-semibold whitespace-nowrap border-b border-gray-200">
                      {t(fieldLabel(column))}
                    </th>
                  ))}
                  <th className="sticky right-0 bg-gray-50 px-2.5 py-2 border-b border-gray-200" aria-label={t("Remove row")} />
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, index) => (
                  <tr key={row.id} className="odd:bg-white even:bg-gray-50/60 hover:bg-emerald-50/40">
                    <td className="sticky left-0 bg-inherit px-2.5 py-1.5 text-gray-500 tabular-nums border-b border-gray-100">
                      {fmt(start + index + 1)}
                    </td>
                    {columns.map((column) => {
                      const value = row.values[column];
                      const editable = EDITABLE_FIELDS.has(column)
                        && !(column === "day" && resolution !== "daily" && resolution !== "hourly")
                        && !(column === "hour" && resolution !== "hourly");
                      const invalid = editable && !isValidReviewCell(column, row.values, resolution, calendar);
                      return (
                        <td key={column} className="px-2 py-1.5 border-b border-gray-100">
                          {editable ? (
                            <input
                              type="number"
                              step={column === "value" ? "any" : "1"}
                              min={column === "hour" ? 0 : column === "year" || column === "month" || column === "day" ? 1 : undefined}
                              max={column === "month" ? 12 : column === "day" ? 31 : column === "hour" ? 23 : undefined}
                              value={value ?? ""}
                              onChange={(event) => updateCell(row.id, column, event.target.value)}
                              aria-label={t("{field} for row {row}", {field: t(fieldLabel(column)), row: start + index + 1})}
                              className={`w-24 rounded-md border bg-white px-2 py-1.5 text-gray-900 focus:outline-none focus:ring-1 ${invalid ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-emerald-600 focus:ring-emerald-600"}`}
                            />
                          ) : (
                            <span className="inline-block min-w-12 max-w-56 truncate px-1.5 py-1.5 text-gray-700" title={String(value ?? "")}>
                              {value === null || value === undefined || value === "" ? "—" : String(value)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="sticky right-0 bg-inherit px-2 py-1 border-b border-gray-100">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        aria-label={t("Remove row {row}", {row: start + index + 1})}
                        title={t("Remove row")}
                        className="grid size-8 place-items-center rounded-md text-gray-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3 text-sm text-gray-600">
            <span>
              {t("Showing {first}–{last} of {total}", {first: fmt(start + 1), last: fmt(Math.min(start + REVIEW_PAGE_SIZE, rows.length)), total: fmt(rows.length)})}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 0}
                onClick={() => onPageChange(page - 1)}
                aria-label={t("Previous page")}
                className="grid size-8 place-items-center rounded-md border border-gray-200 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="min-w-16 text-center tabular-nums">{page + 1} / {pageCount}</span>
              <button
                type="button"
                disabled={page >= pageCount - 1}
                onClick={() => onPageChange(page + 1)}
                aria-label={t("Next page")}
                className="grid size-8 place-items-center rounded-md border border-gray-200 disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/* ── Preview body sub-component ───────────────────────────────────── */
function PreviewBody({ result: r }: { result: ImportNetcdfFileResult }) {
  const {t} = useLocale();
  const m = r.metadata_used || ({} as ImportNetcdfFileResult["metadata_used"]);
  const years = r.years || [];
  const yearText = years.length > 1 ? `${years[0]} – ${years[years.length - 1]}` : String(years[0] ?? "—");

  return (
    <>
      {/* Metadata grid */}
      <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-1.5 mb-4 text-sm">
        <dt className="text-gray-500">{t("Data type")}</dt>
        <dd className="font-medium">{t(TARGETS[r.target] || r.target)}</dd>

        <dt className="text-gray-500">{t("Years")}</dt>
        <dd className="font-medium">{yearText}</dd>

        <dt className="text-gray-500">{t("Resolution")}</dt>
        <dd className="font-medium">{t(RES[r.resolution] || r.resolution)}</dd>

        {r.target === "future" && (
          <>
            <dt className="text-gray-500">{t("Scenario")}</dt>
            <dd className="font-medium">{m.scenario || "—"}</dd>
            <dt className="text-gray-500">{t("Model")}</dt>
            <dd className="font-medium">
              {m.model_name || "—"} · {m.ensemble_member || "—"}
            </dd>
          </>
        )}

        <dt className="text-gray-500">{t("Source")}</dt>
        <dd className="font-medium">{m.source || "—"}</dd>

        <dt className="text-gray-500">{t("Governorates")}</dt>
        <dd className="font-medium">{fmt(r.governorates_used)}</dd>
      </dl>

      {/* Variables table */}
      {r.variables?.length > 0 && (
        <div className="overflow-x-auto mb-1.5">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-gray-500 font-medium">
                <th className="text-start px-3 py-2.5 border-b border-gray-100">{t("File variable")}</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">{t("Saved as")}</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">{t("Unit")}</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">{t("Aggregation")}</th>
              </tr>
            </thead>
            <tbody>
              {r.variables.map((v) => (
                <VariableRow key={v.file_var} v={v} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Notes */}
      <PreviewNotes result={r} />
    </>
  );
}

function VariableRow({ v }: { v: ImportNetcdfVariableResult }) {
  const {t} = useLocale();
  const sameUnit = (v.file_unit || "") === (v.db_unit || "");
  return (
    <tr className="border-b border-gray-50 last:border-0">
      <td className="px-3 py-2.5 whitespace-nowrap">{v.file_var}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <span className="text-gray-400 px-1">→</span>
        {v.code}
        {v.created && (
          <span className="bg-green-50 text-green-700 rounded-full px-2 py-0.5 text-xs ml-2">
            {t("New")}
          </span>
        )}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        {sameUnit ? (
          v.db_unit || "—"
        ) : (
          <>
            {v.file_unit || "—"}
            <span className="text-gray-400 px-1">→</span>
            {v.db_unit || "—"}
          </>
        )}
      </td>
      <td className="px-3 py-2.5">{t(AGG[v.agg] || v.agg)}</td>
    </tr>
  );
}

function PreviewNotes({ result: r }: { result: ImportNetcdfFileResult }) {
  const {t} = useLocale();
  const fresh = (r.variables || []).filter((v) => v.created).map((v) => v.code);
  return (
    <>
      {fresh.length > 0 && (
        <Note variant="info">
          {t("These variables will be auto-created in the database: {variables}", {variables: fresh.join(", ")})}
        </Note>
      )}
      {(r.unmatched_file_variables || []).length > 0 && (
        <Note variant="warn">
          {t("File variables with no matching ClimateVariable (will not be imported): {variables}", {variables: r.unmatched_file_variables.join(", ")})}
        </Note>
      )}
      {(r.governorates_skipped_outside_grid || []).length > 0 && (
        <Note variant="info">
          {t("Governorates outside the file grid (will not be imported): {governorates}", {governorates: r.governorates_skipped_outside_grid.join(", ")})}
        </Note>
      )}
      {(r.warnings || []).map((w, i) => (
        <Note key={i} variant="warn">
          {t(w)}
        </Note>
      ))}
    </>
  );
}

/* ── Note component ───────────────────────────────────────────────── */
const NOTE_STYLES = {
  warn: "bg-amber-50 text-amber-800 border-amber-200",
  err: "bg-red-50 text-red-700 border-red-200",
  ok: "bg-green-50 text-green-800 border-green-200",
  info: "bg-gray-50 text-gray-600 border-gray-200",
} as const;

const NOTE_ICONS = {
  warn: AlertTriangle,
  err: FileWarning,
  ok: Check,
  info: Info,
} as const;

function Note({ variant, children }: { variant: keyof typeof NOTE_STYLES; children: React.ReactNode }) {
  const Icon = NOTE_ICONS[variant];
  return (
    <div className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 mt-2.5 text-sm border ${NOTE_STYLES[variant]}`}>
      <Icon className="size-4 mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

export default function NetcdfUploadPage() {
  return <RoleGate allow="upload"><NetcdfUploadContent /></RoleGate>;
}
