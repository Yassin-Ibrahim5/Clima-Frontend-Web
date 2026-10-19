import {SECTOR_AXIS_TICKS, type SectorRisk} from "@/lib/dashboard-data";
import { ChartCard } from "../shared-components/ChartCard";
import {Bar} from "@/components/dashboard-components/Bar";

const AXIS_MAX = SECTOR_AXIS_TICKS[SECTOR_AXIS_TICKS.length - 1];
const GRID_TICKS = SECTOR_AXIS_TICKS.slice(1, -1);
const labelClass = "w-32 shrink-0 sm:w-44";

export function RiskLayersBySector({sectors}: { sectors: SectorRisk[] }) {
    const top = sectors.reduce((a, b) => b.layers > a.layers ? b : a);
    return (
        <ChartCard
            title="Risk Layers by Sector"
            description="Sectors ranked by their number of associated risk layers."
            summary={{label: "Top Sector", value: `${top.name} | ${top.layers} risk layers`}}
        >
            <ul className="flex flex-col gap-3">
                {sectors.map((s) => (
                    <li key={s.name} className="flex items-center gap-3">
                        <span className={`${labelClass} text-xs leading-4 text-gray-700`}>
                            {s.name}
                        </span>
                        <div className="relative h-5 min-w-0 flex-1 overflow-hidden rounded-sm bg-zinc-100">
                            <Bar
                                aria-hidden="true"
                                percent={(s.layers / AXIS_MAX) * 100}
                                className="absolute inset-y-0 left-0 h-5 rounded-sm"
                            />
                            {GRID_TICKS.map((t) => (
                                <span
                                    key={t}
                                    aria-hidden="true"
                                    className="absolute inset-y-0 w-px bg-neutral-200"
                                    style={{ left: `${(t / AXIS_MAX) * 100}%` }}
                                />
                            ))}
                        </div>
                        <span className="w-6 text-right text-xs font-semibold text-teal-950">
                            {s.layers}
                        </span>
                    </li>
                ))}
            </ul>

            <div className="mt-3 flex items-start gap-3" aria-hidden="true">
                <span className={`${labelClass} text-[0.625rem] text-neutral-500`}>
                    RISK LAYERS
                </span>
                <div className="flex min-w-0 flex-1 justify-between text-[0.625rem] text-neutral-500">
                    {SECTOR_AXIS_TICKS.map((t) => (
                        <span key={t}>{t}</span>
                    ))}
                </div>
                <span className="w-6"/>
            </div>
        </ChartCard>
    )
}