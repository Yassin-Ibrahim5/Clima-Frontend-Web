"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { RoleGate } from "@/components/shared-components/role-gate";
import { useCurrentUser } from "@/hooks/use-current-user";
import { approveUploadHistory, declineUploadHistory, getUploadHistoryRasterPreview, getUploadHistoryRows } from "@/lib/api/auth";
import {useLocale} from "@/components/shared-components/locale-provider";

function formatImportedAt(value: string | null | undefined) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
}

function UploadHistoryRowsContent() {
    const {t} = useLocale();
    const params = useParams<{ uploadId: string }>();
    const uploadId = Number(params.uploadId);
    const router = useRouter();
    const queryClient = useQueryClient();
    const { data: user } = useCurrentUser();
    const isSuperAdmin = user?.role === "super_admin";
    const [page, setPage] = useState(1);
    const [rasterPreviewUrl, setRasterPreviewUrl] = useState<string | null>(null);
    const [rasterPreviewError, setRasterPreviewError] = useState(false);
    const rowsQuery = useQuery({
        queryKey: ["auth", "uploads", uploadId, "rows", page],
        queryFn: ({ signal }) => getUploadHistoryRows(uploadId, page, signal),
        enabled: Number.isInteger(uploadId) && uploadId > 0,
        retry: false,
    });
    const approvalMutation = useMutation({
        mutationFn: approveUploadHistory,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["auth", "uploads"] });
            router.push("/upload-history");
        },
    });
    const declineMutation = useMutation({
        mutationFn: declineUploadHistory,
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["auth", "uploads"] });
            router.push("/upload-history");
        },
    });
    const upload = rowsQuery.data?.upload;
    const importedAt = formatImportedAt(upload?.imported_at);
    const isPendingApproval = upload?.is_pending_approval === true;
    const isPendingRaster = isPendingApproval && upload?.upload_type === "risk_geotiff" && isSuperAdmin;

    useEffect(() => {
        if (!isPendingRaster) {
            setRasterPreviewUrl(null);
            setRasterPreviewError(false);
            return;
        }

        let cancelled = false;
        let objectUrl: string | null = null;
        setRasterPreviewUrl(null);
        setRasterPreviewError(false);
        getUploadHistoryRasterPreview(uploadId)
            .then((blob) => {
                if (cancelled) return;
                objectUrl = URL.createObjectURL(blob);
                setRasterPreviewUrl(objectUrl);
            })
            .catch(() => {
                if (!cancelled) setRasterPreviewError(true);
            });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [isPendingRaster, uploadId]);

    return (
        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <Link href="/upload-history" className="text-sm font-semibold text-emerald-800 hover:text-emerald-950">
                ← {t("Back to upload history")}
            </Link>
            <div className="mt-5">
                <PageHeader
                    title={isPendingApproval ? t("Review upload data") : upload?.original_filename ?? t("Imported rows")}
                    subtitle={upload ? (
                        isPendingApproval
                            ? t("{count} rows staged by {name}", {count: rowsQuery.data?.total.toLocaleString() ?? 0, name: upload.uploader_name || upload.uploader_username})
                            : t("{count} database rows · Uploaded by {name}", {count: upload.rows_imported.toLocaleString(), name: upload.uploader_name || upload.uploader_username})
                    ) : t("Rows saved to the database from this upload.")}
                />
            </div>

            {isPendingApproval && (
                <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
                    <div>
                        <p className="font-semibold text-amber-900">{upload?.original_filename}</p>
                        <p className="mt-1 text-sm font-medium text-amber-900">{t("Awaiting approval")}</p>
                        <p className="mt-1 text-sm text-amber-800">{t("This data is staged for review and has not been added to active climate or risk data.")}</p>
                    </div>
                    {isSuperAdmin && (
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => declineMutation.mutate(uploadId)}
                                disabled={approvalMutation.isPending || declineMutation.isPending}
                                className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                            >
                                {declineMutation.isPending ? t("Declining…") : t("Decline upload")}
                            </button>
                            <button
                                type="button"
                                onClick={() => approvalMutation.mutate(uploadId)}
                                disabled={approvalMutation.isPending || declineMutation.isPending || rowsQuery.data?.total === 0}
                                className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                            >
                                {approvalMutation.isPending ? t("Approving…") : t("Approve upload")}
                            </button>
                        </div>
                    )}
                </section>
            )}
            {(approvalMutation.isError || declineMutation.isError) && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {t(declineMutation.isError ? "Could not decline this upload." : "Could not approve this upload.")}
                </p>
            )}

            {isPendingRaster && (
                <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
                        <h2 className="font-semibold text-gray-950">{t("GeoTIFF raster preview")}</h2>
                        <p className="mt-1 text-sm text-gray-600">{t("This colorized raster is what will be published after approval.")}</p>
                    </div>
                    <div className="grid min-h-48 place-items-center bg-slate-50 p-4">
                        {rasterPreviewUrl ? (
                            <img src={rasterPreviewUrl} alt={t("Preview of the pending GeoTIFF risk raster")} className="max-h-[560px] max-w-full rounded-lg object-contain" />
                        ) : rasterPreviewError ? (
                            <p role="alert" className="text-sm text-red-700">{t("Could not load the raster preview.")}</p>
                        ) : (
                            <p className="text-sm text-gray-600">{t("Loading raster preview…")}</p>
                        )}
                    </div>
                </section>
            )}

            <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="font-semibold text-gray-950">{t(isPendingApproval ? "Data awaiting approval" : "Saved database rows")}</h2>
                        {importedAt && <p className="mt-1 text-sm text-gray-600">{t("Imported {date}", {date: importedAt})}</p>}
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                        {t("{count} rows", {count: rowsQuery.data?.total.toLocaleString() ?? 0})}
                    </span>
                </div>

                {rowsQuery.isPending ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t("Loading upload preview…")}</p>
                ) : rowsQuery.isError ? (
                    <p role="alert" className="px-6 py-10 text-center text-sm text-red-700">{t("Could not load rows from this upload.")}</p>
                ) : rowsQuery.data.results.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t(isPendingApproval ? "There are no rows to import from this upload." : "There are no saved rows for this upload.")}</p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-max border-collapse text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="whitespace-nowrap px-5 py-3 font-semibold">#</th>
                                        {rowsQuery.data.columns.map((column) => (
                                            <th key={column.key} className="whitespace-nowrap px-5 py-3 font-semibold">{t(column.label)}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {rowsQuery.data.results.map((row) => (
                                        <tr key={row.row_number}>
                                            <td className="px-5 py-3 text-gray-500">{row.row_number}</td>
                                            {rowsQuery.data.columns.map((column) => {
                                                const value = row[column.key];
                                                return (
                                                    <td key={column.key} className="whitespace-nowrap px-5 py-3 text-gray-800">
                                                        {value == null ? "—" : typeof value === "number" ? value.toLocaleString() : value}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rowsQuery.data.pages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 sm:px-6">
                                <p className="text-sm text-gray-600">{t("Page {page} of {pages}", {page: rowsQuery.data.page, pages: rowsQuery.data.pages})}</p>
                                <div className="flex gap-2">
                                    <button className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} type="button">{t("Previous")}</button>
                                    <button className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40" disabled={page >= rowsQuery.data.pages} onClick={() => setPage((current) => current + 1)} type="button">{t("Next")}</button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}

export default function UploadHistoryRowsPage() {
    return <RoleGate allow="upload"><UploadHistoryRowsContent /></RoleGate>;
}
