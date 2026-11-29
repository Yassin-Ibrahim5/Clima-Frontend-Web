"use client";

import type { GovernorateRisk } from "@/lib/dashboard-data";
import { Bar } from "./Bar";
import { ChartCard } from "@/components/shared-components/ChartCard";
import {useLocale} from "@/components/shared-components/locale-provider";

interface PriorityGovernoratesProps {
    items: GovernorateRisk[];
    description?: string;
    /** What `risks` counts, e.g. "days above 40°C". */
    unitLabel?: string;
}

export function PriorityGovernorates({
                                         items,
                                         description = "Governorates ranked by their associated climate risk layers",
                                         unitLabel = "Risks Projected",
                                     }: PriorityGovernoratesProps) {
    const {t} = useLocale();
    const top = items.length > 0 ? items.reduce((a, b) => (b.risks > a.risks ? b : a)) : undefined;
    // Leaves room after the longest bar for its value label.
    const scaleMax = Math.max(1, ...items.map((i) => i.risks)) * 1.2;

    return (
        <ChartCard
            title="Highest Priority Governorates"
            description={description}
            headerClassName="content-center"
            summary={{
                label: "Top Risk",
                value: top ? `${top.name} | ${top.risks} ${unitLabel}` : "No data",
            }}
        >
            {items.length === 0 ? (
                <p className="py-6 text-sm text-gray-500">{t("No data for the selected filters.")}</p>
            ) : (
                <ul className="flex h-48 flex-col justify-between py-0.75">
                    {items.map((g) => (
                        <li key={g.name} className="flex items-center">
                            <Bar
                                percent={Math.max((g.risks / scaleMax) * 100, 2)}
                                tone={g.tone}
                                className="flex items-center overflow-hidden whitespace-nowrap pl-2.5 text-[10px] leading-4 text-gray-50"
                            >
                                {g.name}
                            </Bar>
                            <span className="ml-3 font-['Inter'] text-xs text-gray-950">{g.risks}</span>
                        </li>
                    ))}
                </ul>
            )}
        </ChartCard>
    );
}
