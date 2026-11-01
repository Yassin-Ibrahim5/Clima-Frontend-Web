
"use client";

import type {
    RiskGovernorateSummariesResponse,
} from "@/lib/api/types/risk-rasters";

interface GovernorateRiskOverviewProps {
    data: RiskGovernorateSummariesResponse;
}

export function GovernorateRiskOverview({
    data,
}: GovernorateRiskOverviewProps) {
    const governorateSummaries = data.results ?? [];

    const rankedGovernorates = governorateSummaries
        .filter((governorate) => governorate.mean_value !== null)
        .sort(
            (a, b) =>
                (b.mean_value ?? 0) - (a.mean_value ?? 0),
        );

    const highestRisk = rankedGovernorates[0];
    const lowestRisk = rankedGovernorates[rankedGovernorates.length - 1];

    const riskDistribution = governorateSummaries
        .reduce<
            Array<{
                class: number;
                label_en: string;
                color: string;
                count: number;
            }>
        >((distribution, governorate) => {
            governorate.class_distribution.forEach((band) => {
                const existing = distribution.find(
                    (item) => item.class === band.class,
                );

                if (existing) {
                    existing.count += band.count;
                } else {
                    distribution.push({
                        class: band.class,
                        label_en: band.label_en,
                        color: band.color,
                        count: band.count,
                    });
                }
            });

            return distribution;
        }, [])
        .sort((a, b) => a.class - b.class);

    const totalRiskPixels = riskDistribution.reduce(
        (total, band) => total + band.count,
        0,
    );

    return (
        <div className="mt-8 space-y-6">
            <div>
                <h2 className="text-xl font-semibold text-gray-900">
                    Governorate Risk Overview
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                    Risk statistics across Egypt's governorates for the selected layer.
                </p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Highest Risk</p>
                    <p className="mt-2 text-lg font-semibold text-gray-900">
                        {highestRisk?.governorate_name_en ?? "N/A"}
                    </p>
                    <p
                        className="mt-1 text-sm font-medium"
                        style={{ color: highestRisk?.risk_color }}
                    >
                        {highestRisk?.risk_label_en ?? "N/A"}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                        Mean score: {highestRisk?.mean_value?.toFixed(2) ?? "N/A"}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Lowest Risk</p>
                    <p className="mt-2 text-lg font-semibold text-gray-900">
                        {lowestRisk?.governorate_name_en ?? "N/A"}
                    </p>
                    <p
                        className="mt-1 text-sm font-medium"
                        style={{ color: lowestRisk?.risk_color }}
                    >
                        {lowestRisk?.risk_label_en ?? "N/A"}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                        Mean score: {lowestRisk?.mean_value?.toFixed(2) ?? "N/A"}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <p className="text-sm text-gray-500">Governorates Analyzed</p>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                        {data.count}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                        Out of 27 governorates
                    </p>
                </div>
            </div>

            {/* Risk Distribution */}
            <div className="rounded-xl border border-gray-200 bg-white p-5">
                <h3 className="font-semibold text-gray-900">
                    Overall Risk Distribution
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                    Distribution of raster pixels across risk categories.
                </p>

                <div className="mt-5 space-y-4">
                    {riskDistribution.map((band) => {
                        const percentage =
                            totalRiskPixels > 0
                                ? (band.count / totalRiskPixels) * 100
                                : 0;

                        return (
                            <div key={band.class}>
                                <div className="mb-1 flex justify-between gap-3 text-sm">
                                    <span className="font-medium text-gray-700">
                                        {band.label_en}
                                    </span>
                                    <span className="text-gray-500">
                                        {percentage.toFixed(1)}%
                                    </span>
                                </div>

                                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${percentage}%`,
                                            backgroundColor: band.color,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Governorate Ranking */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 p-5">
                    <h3 className="font-semibold text-gray-900">
                        Governorate Risk Ranking
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                        Ranked from highest to lowest mean risk score.
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500">
                            <tr>
                                <th className="px-5 py-3 font-medium">#</th>
                                <th className="px-5 py-3 font-medium">Governorate</th>
                                <th className="px-5 py-3 font-medium">Mean Score</th>
                                <th className="px-5 py-3 font-medium">Risk Level</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-gray-100">
                            {rankedGovernorates.map((governorate, index) => (
                                <tr key={governorate.governorate_code}>
                                    <td className="px-5 py-3 text-gray-500">
                                        {index + 1}
                                    </td>
                                    <td className="px-5 py-3 font-medium text-gray-900">
                                        {governorate.governorate_name_en}
                                    </td>
                                    <td className="px-5 py-3 text-gray-700">
                                        {governorate.mean_value?.toFixed(2)}
                                    </td>
                                    <td className="px-5 py-3">
                                        <span className="inline-flex items-center gap-2">
                                            <span
                                                className="h-2.5 w-2.5 rounded-full"
                                                style={{
                                                    backgroundColor: governorate.risk_color,
                                                }}
                                            />
                                            {governorate.risk_label_en}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
