"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { RoleGate } from "@/components/shared-components/role-gate";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { useCurrentUser } from "@/hooks/use-current-user";
import { getUploadHistory } from "@/lib/api/auth";
import {useLocale} from "@/components/shared-components/locale-provider";

const UPLOAD_LABELS = {
    climate_netcdf: "Climate data · NetCDF",
    risk_geotiff: "Risk layer · GeoTIFF",
} as const;

function formatImportedAt(value: string | null | undefined) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function UploadHistoryContent() {
    const {t} = useLocale();
    const [page, setPage] = useState(1);
    const { data: user } = useCurrentUser();
    const isSuperAdmin = user?.role === "super_admin";
    const historyQuery = useQuery({
        queryKey: ["auth", "uploads", page],
        queryFn: ({ signal }) => getUploadHistory(page, signal),
        retry: false,
    });
    return (
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <PageHeader
                title={isSuperAdmin ? "Review uploads" : "My uploads"}
                subtitle={isSuperAdmin ? "Approve admin submissions and review imported data." : "Files you uploaded and their approval status."}
            />

            <section className="mt-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                    <h2 className="font-semibold text-gray-950">{t("Uploads and approvals")}</h2>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                        {t("{count} files", {count: historyQuery.data?.total ?? 0})}
                    </span>
                </div>

                {historyQuery.isPending ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t("Loading upload history…")}</p>
                ) : historyQuery.isError ? (
                    <p role="alert" className="px-6 py-10 text-center text-sm text-red-700">{t("Could not load upload history.")}</p>
                ) : historyQuery.data.results.length === 0 ? (
                    <p className="px-6 py-10 text-center text-sm text-gray-600">{t("There are no uploads yet.")}</p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                                    <tr>
                                        <th className="px-6 py-3 font-semibold">{t("File")}</th>
                                        {isSuperAdmin && <th className="px-6 py-3 font-semibold">{t("Uploaded by")}</th>}
                                        <th className="px-6 py-3 font-semibold">{t("Type")}</th>
                                        <th className="px-6 py-3 font-semibold">{t("Status")}</th>
                                        <th className="px-6 py-3 font-semibold">{t("Rows / preview")}</th>
                                        <th className="px-6 py-3 font-semibold">{t("Imported at")}</th>
                                        {isSuperAdmin && <th className="px-6 py-3 font-semibold">{t("Approval")}</th>}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {historyQuery.data.results.map((item) => (
                                        <tr key={item.id}>
                                            <td className="max-w-sm px-6 py-4">
                                                <p className="truncate font-medium text-gray-900" title={item.original_filename}>{item.original_filename}</p>
                                                {item.is_replacement && <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">{t("Replacement")}</span>}
                                                {item.reference_id != null && <p className="mt-1 text-xs text-gray-500">{t("Record #{id}", {id: item.reference_id})}</p>}
                                            </td>
                                            {isSuperAdmin && (
                                                <td className="px-6 py-4">
                                                    <p className="font-medium text-gray-900">{item.uploader_name || item.uploader_username}</p>
                                                    <p className="mt-0.5 text-xs text-gray-500">@{item.uploader_username} · {item.uploader_role.replace("_", " ")}</p>
                                                </td>
                                            )}
                                            <td className="px-6 py-4 text-gray-700">{t(UPLOAD_LABELS[item.upload_type])}</td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.approval_status === "pending" ? "bg-amber-50 text-amber-800" : item.approval_status === "declined" ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>
                                                    {t(item.approval_status === "pending" ? "Awaiting approval" : item.approval_status === "declined" ? "Declined" : "Approved")}
                                                </span>
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4">
                                                {item.is_imported ? (
                                                    <Link href={`/upload-history/${item.id}`} className="font-semibold text-emerald-800 hover:text-emerald-950">
                                                        {t("View {count} rows", {count: item.rows_imported.toLocaleString()})}
                                                    </Link>
                                                ) : item.approval_status === "pending" && isSuperAdmin ? (
                                                    <Link href={`/upload-history/${item.id}`} className="font-semibold text-emerald-800 hover:text-emerald-950">
                                                        {t("Review data")}
                                                    </Link>
                                                ) : <span className="text-gray-500">—</span>}
                                            </td>
                                            <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                                                {formatImportedAt(item.imported_at)}
                                            </td>
                                            {isSuperAdmin && (
                                                <td className="whitespace-nowrap px-6 py-4">
                                                    {item.approval_status === "pending" ? (
                                                        <span className="text-gray-600">{t("Review data before approving")}</span>
                                                    ) : item.approval_status === "declined" ? (
                                                        <span className="font-medium text-red-700">{t("Declined")}</span>
                                                    ) : <span className="text-gray-500">—</span>}
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {historyQuery.data.pages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 sm:px-6">
                                <p className="text-sm text-gray-600">{t("Page {page} of {pages}", {page: historyQuery.data.page, pages: historyQuery.data.pages})}</p>
                                <div className="flex gap-2">
                                    <button className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} type="button">{t("Previous")}</button>
                                    <button className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40" disabled={page >= historyQuery.data.pages} onClick={() => setPage((current) => current + 1)} type="button">{t("Next")}</button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}

export default function UploadHistoryPage() {
    return <RoleGate allow="upload"><UploadHistoryContent /></RoleGate>;
}
