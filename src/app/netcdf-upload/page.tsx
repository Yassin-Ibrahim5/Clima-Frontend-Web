"use client";

import { useState, useRef, useCallback, type DragEvent } from "react";
import { uploadNetcdf, importNetcdf } from "@/lib/api/netcdf";
import type {
  UploadNetcdfResponse,
  ImportNetcdfOptions,
  ImportNetcdfFileResult,
  ImportNetcdfVariableResult,
} from "@/lib/api/types";
import { Check, Upload, Loader2, AlertTriangle, Info, FileWarning } from "lucide-react";

/* ── label maps ────────────────────────────────────────────────────── */
const TARGETS: Record<string, string> = {
  future: "Future (Scenario)",
  historical: "Historical",
};
const AGG: Record<string, string> = { mean: "Mean", sum: "Sum" };
const RES: Record<string, string> = { monthly: "Monthly", daily: "Daily" };

const fmt = (n: number) => n.toLocaleString("en-US");

/* ── step logic ────────────────────────────────────────────────────── */
type Stage = "upload" | "review" | "done";

const STEP_LABELS = ["Upload", "Review", "Import"] as const;

function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center mb-6" aria-label="Import steps">
      {STEP_LABELS.map((label, i) => {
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
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ── main page ─────────────────────────────────────────────────────── */
export default function NetcdfUploadPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // state
  const [stage, setStage] = useState<Stage>("upload");
  const [uploadData, setUploadData] = useState<UploadNetcdfResponse | null>(null);
  const [previewResult, setPreviewResult] = useState<ImportNetcdfFileResult | null>(null);
  const [doneResult, setDoneResult] = useState<ImportNetcdfFileResult | null>(null);

  const [busyText, setBusyText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // import options
  const [optTarget, setOptTarget] = useState("");
  const [optRes, setOptRes] = useState("monthly");
  const [optSource, setOptSource] = useState("");
  const [optMode, setOptMode] = useState("");
  const [optReplace, setOptReplace] = useState(true);
  const [optDelete, setOptDelete] = useState(false);

  /* ── helpers ─────────────────────────────────────────────────────── */
  const buildOptions = useCallback(() => {
    if (!uploadData) throw new Error("No upload data");
    const o: { filename: string } & ImportNetcdfOptions = {
      filename: uploadData.filename,
      replace: optReplace,
    };
    if (optTarget) o.target = optTarget as "historical" | "future";
    if (optRes !== "monthly") o.resolution = optRes as "daily";
    if (optTarget === "historical") {
      if (optSource.trim()) o.source = optSource.trim();
      if (optMode.trim()) o.data_mode = optMode.trim();
    }
    return o;
  }, [uploadData, optTarget, optRes, optSource, optMode, optReplace]);

  const currentStep = stage === "upload" ? 1 : stage === "review" ? 2 : 4;

  /* ── 1) upload ──────────────────────────────────────────────────── */
  const handleFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setErrorText(null);
    setBusyText("Uploading file…");
    try {
      const data = await uploadNetcdf(file);
      setUploadData(data);
      setStage("review");
      setBusyText(null);
      // auto-preview
      await runPreviewWith(data);
    } catch (e) {
      setBusyText(null);
      setErrorText(e instanceof Error ? e.message : "File upload failed");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── 2) preview ─────────────────────────────────────────────────── */
  const runPreviewWith = async (data: UploadNetcdfResponse) => {
    setPreviewResult(null);
    try {
      const body = {
        filename: data.filename,
        replace: optReplace,
        ...(optTarget && { target: optTarget as "historical" | "future" }),
        ...(optRes !== "monthly" && { resolution: optRes as "daily" }),
        dry_run: true as const,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (r) setPreviewResult(r);
      else setErrorText("No preview results returned");
    } catch (e) {
      setErrorText(e instanceof Error ? e.message : "File analysis failed");
    }
  };

  const runPreview = async () => {
    if (!uploadData) return;
    setErrorText(null);
    setBusyText("Analyzing file…");
    try {
      const body = {
        ...buildOptions(),
        dry_run: true as const,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (r) setPreviewResult(r);
      else setErrorText("No preview results returned");
    } catch (e) {
      setErrorText(e instanceof Error ? e.message : "File analysis failed");
    } finally {
      setBusyText(null);
    }
  };

  /* ── 3) import ──────────────────────────────────────────────────── */
  const doImport = async () => {
    if (!uploadData) return;
    setErrorText(null);
    setBusyText("Importing…");
    try {
      const body = {
        ...buildOptions(),
        delete_after: optDelete,
      };
      const resp = await importNetcdf(body);
      const r = resp.results?.[0];
      if (!r || r.status === "error") throw new Error((r as any)?.error || "Import failed");
      setDoneResult(r);
      setStage("done");
    } catch (e) {
      setErrorText(e instanceof Error ? e.message : "Import failed");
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
    setErrorText(null);
    setBusyText(null);
    setOptTarget("");
    setOptRes("monthly");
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
        Climate Data Import
      </h1>
      <p className="text-gray-500 mb-7">
        Upload a NetCDF file, review what will be saved, then confirm the import.
      </p>

      <Stepper current={currentStep} />

      {/* global status messages */}
      {busyText && (
        <div className="flex items-center gap-2.5 text-gray-500 py-1.5 mb-3">
          <Loader2 className="size-[18px] animate-spin text-emerald-600" />
          {busyText}
        </div>
      )}
      {errorText && (
        <div className="rounded-lg px-3.5 py-2.5 mb-3 text-sm bg-red-50 text-red-700 border border-red-200">
          {errorText}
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
              Drag a NetCDF file here or click to browse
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
                Upload another file
              </button>
            </div>
          </section>

          {/* Preview card */}
          <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
            <h2 className="text-lg font-semibold mb-3.5">What will be imported</h2>

            {/* Preview body */}
            {!previewResult && !busyText && (
              <div className="flex items-center gap-2.5 text-gray-500 py-1.5">
                <Loader2 className="size-[18px] animate-spin text-emerald-600" />
                Analyzing file…
              </div>
            )}
            {previewResult && previewResult.status === "error" && (
              <div className="rounded-lg px-3.5 py-2.5 text-sm bg-red-50 text-red-700">
                {(previewResult as any).error || "Failed to analyze file"}
              </div>
            )}
            {previewResult && previewResult.status !== "error" && (
              <PreviewBody result={previewResult} />
            )}

            {/* Import options */}
            <details className="mt-4.5 border-t border-gray-100 pt-3.5">
              <summary className="cursor-pointer font-medium text-gray-700 select-none">
                Import options
              </summary>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
                <label className="block text-sm text-gray-500">
                  Data type
                  <select
                    value={optTarget}
                    onChange={(e) => {
                      setOptTarget(e.target.value);
                      runPreview();
                    }}
                    className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                  >
                    <option value="">Auto-detect (from file)</option>
                    <option value="future">Future (Scenario)</option>
                    <option value="historical">Historical</option>
                  </select>
                </label>
                <label className="block text-sm text-gray-500">
                  Temporal resolution
                  <select
                    value={optRes}
                    onChange={(e) => {
                      setOptRes(e.target.value);
                      runPreview();
                    }}
                    className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="daily">Daily (future only)</option>
                  </select>
                </label>
              </div>
              {optTarget === "historical" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-3.5">
                  <label className="block text-sm text-gray-500">
                    Source
                    <input
                      type="text"
                      placeholder="e.g. ERA5"
                      value={optSource}
                      onChange={(e) => setOptSource(e.target.value)}
                      onBlur={runPreview}
                      className="block w-full mt-1 px-2.5 py-2 border border-gray-200 rounded-lg bg-white text-gray-900 text-sm"
                    />
                  </label>
                  <label className="block text-sm text-gray-500">
                    Data mode
                    <input
                      type="text"
                      placeholder="e.g. reanalysis"
                      value={optMode}
                      onChange={(e) => setOptMode(e.target.value)}
                      onBlur={runPreview}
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
                      setOptReplace(e.target.checked);
                      runPreview();
                    }}
                    className="accent-emerald-600"
                  />
                  Replace existing data for the same variable and period
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={optDelete}
                    onChange={(e) => setOptDelete(e.target.checked)}
                    className="accent-emerald-600"
                  />
                  Delete file from server after import
                </label>
              </div>
            </details>

            {/* Import button */}
            <div className="flex flex-wrap gap-2.5 mt-5">
              <button
                type="button"
                disabled={!previewResult || !(previewResult.variables?.length) || !!busyText}
                onClick={doImport}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
              >
                {busyText === "Importing…" ? "Importing…" : "Import to database"}
              </button>
            </div>
          </section>
        </>
      )}

      {/* ── Stage 3: Done ────────────────────────────────────────── */}
      {stage === "done" && doneResult && (
        <section className="bg-white border border-gray-200 rounded-xl p-6 mb-4">
          <h2 className="text-lg font-semibold mb-3">Import complete</h2>
          <div className="text-4xl font-semibold tabular-nums leading-tight mb-2">
            {fmt(doneResult.rows_processed)} <span className="text-base font-normal text-gray-500">rows</span>
          </div>
          <p className="text-sm text-gray-700 mb-3">
            {doneResult.variables?.map((v) => v.code).join(", ")} ·{" "}
            {doneResult.years?.[0]}
            {doneResult.years?.length > 1 ? ` – ${doneResult.years[doneResult.years.length - 1]}` : ""}
          </p>

          {/* warnings / notes */}
          {Object.entries(doneResult.governorates_without_data || {}).map(([code, govs]) => (
            <Note key={code} variant="warn">
              No data for variable {code} in: {(govs as string[]).join(", ")}
            </Note>
          ))}
          {doneResult.incomplete_periods_dropped > 0 && (
            <Note variant="info">
              {fmt(doneResult.incomplete_periods_dropped)} incomplete periods were dropped.
            </Note>
          )}
          {optDelete && <Note variant="info">File deleted from server.</Note>}

          <div className="mt-5">
            <button
              type="button"
              onClick={reset}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg px-5 py-2.5 text-sm transition-colors"
            >
              Import another file
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

/* ── Preview body sub-component ───────────────────────────────────── */
function PreviewBody({ result: r }: { result: ImportNetcdfFileResult }) {
  const m = r.metadata_used || ({} as ImportNetcdfFileResult["metadata_used"]);
  const years = r.years || [];
  const yearText = years.length > 1 ? `${years[0]} – ${years[years.length - 1]}` : String(years[0] ?? "—");

  return (
    <>
      {/* Metadata grid */}
      <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-1.5 mb-4 text-sm">
        <dt className="text-gray-500">Data type</dt>
        <dd className="font-medium">{TARGETS[r.target] || r.target}</dd>

        <dt className="text-gray-500">Years</dt>
        <dd className="font-medium">{yearText}</dd>

        <dt className="text-gray-500">Resolution</dt>
        <dd className="font-medium">{RES[r.resolution] || r.resolution}</dd>

        {r.target === "future" && (
          <>
            <dt className="text-gray-500">Scenario</dt>
            <dd className="font-medium">{m.scenario || "—"}</dd>
            <dt className="text-gray-500">Model</dt>
            <dd className="font-medium">
              {m.model_name || "—"} · {m.ensemble_member || "—"}
            </dd>
          </>
        )}

        <dt className="text-gray-500">Source</dt>
        <dd className="font-medium">{m.source || "—"}</dd>

        <dt className="text-gray-500">Governorates</dt>
        <dd className="font-medium">{fmt(r.governorates_used)}</dd>
      </dl>

      {/* Variables table */}
      {r.variables?.length > 0 && (
        <div className="overflow-x-auto mb-1.5">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="text-gray-500 font-medium">
                <th className="text-start px-3 py-2.5 border-b border-gray-100">File variable</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">Saved as</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">Unit</th>
                <th className="text-start px-3 py-2.5 border-b border-gray-100">Monthly aggregation</th>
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
  const sameUnit = (v.file_unit || "") === (v.db_unit || "");
  return (
    <tr className="border-b border-gray-50 last:border-0">
      <td className="px-3 py-2.5 whitespace-nowrap">{v.file_var}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">
        <span className="text-gray-400 px-1">→</span>
        {v.code}
        {v.created && (
          <span className="bg-green-50 text-green-700 rounded-full px-2 py-0.5 text-xs ml-2">
            New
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
      <td className="px-3 py-2.5">{AGG[v.agg] || v.agg}</td>
    </tr>
  );
}

function PreviewNotes({ result: r }: { result: ImportNetcdfFileResult }) {
  const fresh = (r.variables || []).filter((v) => v.created).map((v) => v.code);
  return (
    <>
      {fresh.length > 0 && (
        <Note variant="info">
          These variables will be auto-created in the database: {fresh.join(", ")}
        </Note>
      )}
      {(r.unmatched_file_variables || []).length > 0 && (
        <Note variant="warn">
          File variables with no matching ClimateVariable (will not be imported): {r.unmatched_file_variables.join(", ")}
        </Note>
      )}
      {(r.governorates_skipped_outside_grid || []).length > 0 && (
        <Note variant="info">
          Governorates outside the file grid (will not be imported): {r.governorates_skipped_outside_grid.join(", ")}
        </Note>
      )}
      {(r.warnings || []).map((w, i) => (
        <Note key={i} variant="warn">
          {w}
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
