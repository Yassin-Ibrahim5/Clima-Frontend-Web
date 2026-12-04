"use client";

import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {useLocale} from "@/components/shared-components/locale-provider";
import type {ProfileComparisonRow} from "@/lib/api/types/profile";
import {formatProfileValue} from "@/lib/mappers/profile";

function selectedValue(row: ProfileComparisonRow) {
    if (row.baseline_value != null) return {value: row.baseline_value, source: "Observed"};
    if (row.future_value != null) return {value: row.future_value, source: "Projected"};
    return {value: null, source: "No data"};
}

export function ClimateMetricsTable({rows, year}: {rows: ProfileComparisonRow[]; year: number}) {
    const {locale, t} = useLocale();

    return (
        <ProfileCard
            title="Climate metrics for {year}"
            titleParams={{year}}
            description="Annual values for all climate variables available in the selected governorate and year."
        >
            <div className="overflow-x-auto rounded-lg border border-gray-300">
                <table className="w-full min-w-[600px] border-collapse text-sm">
                    <thead className="bg-gray-50 text-start">
                        <tr>
                            <th className="px-4 py-3 font-medium">{t("Climate Metric")}</th>
                            <th className="px-4 py-3 font-medium">{t("Value in year {year}", {year})}</th>
                            <th className="px-4 py-3 font-medium">{t("Data source")}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const label = locale === "ar"
                                ? row.name_ar || row.name_en
                                : locale === "fr"
                                    ? row.name_fr || row.name_en
                                    : row.name_en;
                            const current = selectedValue(row);
                            return (
                                <tr key={row.code} className="border-t">
                                    <td className="px-4 py-3 font-medium">{label}</td>
                                    <td className="px-4 py-3 tabular-nums">{formatProfileValue(current.value, row.unit)}</td>
                                    <td className="px-4 py-3 text-muted-foreground">{t(current.source)}</td>
                                </tr>
                            );
                        })}
                        {!rows.length && (
                            <tr>
                                <td colSpan={3} className="px-4 py-5 text-center text-muted-foreground">
                                    {t("No climate data is available for the selected year.")}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </ProfileCard>
    );
}
