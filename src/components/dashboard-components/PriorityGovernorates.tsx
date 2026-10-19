import type { GovernorateRisk } from "@/lib/dashboard-data";
import { Bar } from "./Bar";
import { ChartCard } from "../shared-components/ChartCard";

// Leaves room after the longest bar for its value label.
const SCALE_MAX = 30;

export function PriorityGovernorates({ items }: { items: GovernorateRisk[] }) {
    const top = items.reduce((a, b) => (b.risks > a.risks ? b : a));

    return (
        <ChartCard
            title="Highest Priority Governorates"
            description="Governorates ranked by their associated climate risk layers"
            headerClassName="content-center"
            summary={{ label: "Top Risk", value: `${top.name} | ${top.risks} Risks Projected` }}
        >
            <ul className="flex h-48 flex-col justify-between py-0.75">
                {items.map((g) => (
                    <li key={g.name} className="flex items-center">
                        <Bar
                            percent={(g.risks / SCALE_MAX) * 100}
                            tone={g.tone}
                            className="flex items-center overflow-hidden whitespace-nowrap pl-2.5 text-[10px] leading-4 text-gray-50"
                        >
                            {g.name}
                        </Bar>
                        <span className="ml-3 font-['Inter'] text-xs text-gray-950">{g.risks}</span>
                    </li>
                ))}
            </ul>
        </ChartCard>
    );
}