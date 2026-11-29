"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { RoleGate } from "@/components/shared-components/role-gate";
import { getUploadHistoryRows } from "@/lib/api/auth";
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
    const [page, setPage] = useState(1);
    const rowsQuery = useQuery({
        queryKey: ["auth", "uploads", uploadId, "rows", page],
        queryFn: ({ signal }) => getUploadHistoryRows(uploadId, page, signal),
        enabled: Number.isInteger(uploadId) && uploadId > 0,
        retry: false,
    });
    const upload = rowsQuery.data?.upload;
    const importedAt = formatImportedAt(upload?.imported_at);

    return (
        <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <Link href="/upload-history" className="text-sm font-semibold text-emerald-800 hover:text-emerald-950">
                ← {t("Back to upload history")}
            </Link>
            <div className="mt-5">
                <PageHeader
                    title={upload?.original_filename ?? "Imported rows"}
                    subtitle={upload ? t("{count} database rows · Uploaded by {name}", {count: upload.rows_imported.toLocaleString(), name: upload.uploader_name || upload.uploader_username}) : t("Rows saved to the database from this upload.")}
                />
            </div>

            <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 className="font-semibold text-gray-950">{t("Saved database rows")}</h2>
                        {importedAt && <p className="mt-1 text-sm text-gray-600">{t("Imported {date}", {date: importedAt})}</p>}
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                        {t("{count} rows", {count: rowsQuery.data?.total.toLocaleString() ?? 0})}
                    </span>
                </div>

                {rowsQuery.isPending ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t("Loading imported rows…")}</p>
                ) : rowsQuery.isError ? (
                    <p role="alert" className="px-6 py-10 text-center text-sm text-red-700">{t("Could not load rows from this upload.")}</p>
                ) : rowsQuery.data.results.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t("There are no saved rows for this upload.")}</p>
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
