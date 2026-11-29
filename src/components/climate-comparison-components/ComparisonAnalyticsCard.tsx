"use client";

import {AlertTriangle, Info, Layers} from "lucide-react";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import type {EnhancedComparisonRow} from "@/lib/mappers/comparison";
import {useLocale} from "@/components/shared-components/locale-provider";

export function ComparisonAnalyticsCard({
    summary,
    warnings = [],
    notes = [],
    rows = [],
}: {
    summary: string;
    warnings?: string[];
    notes?: string[];
    rows?: EnhancedComparisonRow[];
}) {
    const {t} = useLocale();
    const ensembleSides = rows.filter((r) => r.ensemble && r.ensemble.models && r.ensemble.models.length > 0);

    return (
        <ProfileCard
            variant="info"
            title="Analytics & Insights"
            className="gap-4 p-5"
            titleClassName="text-xl leading-7 text-foreground font-semibold"
        >
            <div className="flex flex-col gap-4 text-xs leading-5">
                <div className="rounded-xl bg-white p-4 border border-gray-200 shadow-2xs">
                    <h4 className="text-sm font-semibold text-gray-900 mb-1">{t("Key Findings")}</h4>
                    <p className="text-gray-700 leading-relaxed text-[13px]">{summary}</p>
                </div>

                {warnings.length > 0 && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-amber-900 flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 font-semibold text-xs text-amber-950">
                            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                            <span>{t("Warnings & Limitations")}</span>
                        </div>
                        <ul className="flex flex-col gap-1 list-disc list-inside text-xs pl-1">
                            {warnings.map((w, idx) => (
                                <li key={idx}>{w}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {notes.length > 0 && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-3.5 text-emerald-900 flex flex-col gap-2">
                        <div className="flex items-center gap-1.5 font-semibold text-xs text-emerald-950">
                            <Info className="h-4 w-4 text-emerald-700 shrink-0" />
                            <span>{t("Analysis Notes")}</span>
                        </div>
                        <ul className="flex flex-col gap-1 list-disc list-inside text-xs pl-1">
                            {notes.map((n, idx) => (
                                <li key={idx}>{n}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {ensembleSides.length > 0 && (
                    <div className="flex flex-col gap-2.5 mt-1">
                        <div className="flex items-center gap-1.5 font-semibold text-xs text-gray-900">
                            <Layers className="h-4 w-4 text-sky-700 shrink-0" />
                            <span>{t("Ensemble Model Projections")}</span>
                        </div>
                        {ensembleSides.map((s) => (
                            <details
                                key={s.index}
                                className="group rounded-xl border border-gray-200 bg-white p-3 text-xs shadow-2xs transition-all open:ring-1 open:ring-gray-300"
                            >
                                <summary className="cursor-pointer font-medium text-gray-900 list-none flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-2 w-2 rounded-full shrink-0"
                                            style={{backgroundColor: s.color}}
                                        />
                                        <span>{s.label}</span>
                                        <span className="text-gray-500 text-[11px]">
                                            ({s.ensemble?.model_count} models, {s.aggregation.toLowerCase()} {s.ensemble?.mean?.toFixed(2)})
                                        </span>
                                    </div>
                                    <span className="text-gray-400 group-open:rotate-180 transition-transform">▾</span>
                                </summary>
                                <div className="mt-2.5 border-t border-gray-100 pt-2">
                                    <table className="w-full text-left text-[11px]">
                                        <thead>
                                            <tr className="border-b border-gray-100 text-gray-500">
                                                <th className="py-1">{t("Climate Model")}</th>
                                                <th className="py-1">{s.aggregation}</th>
                                                <th className="py-1 text-right">{t("Records")}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {s.ensemble?.models?.map((m, mIdx) => (
                                                <tr key={mIdx} className="border-b border-gray-50">
                                                    <td className="py-1 font-mono text-[10px] text-gray-700">{m.model_name}</td>
                                                    <td className="py-1 font-semibold text-gray-900">{m.average.toFixed(2)}</td>
                                                    <td className="py-1 text-right text-gray-500">{m.count}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </details>
                        ))}
                    </div>
                )}
            </div>
        </ProfileCard>
    );
}
