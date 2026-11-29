"use client";

import type {SectorRisk} from "@/lib/dashboard-data";
import {Bar} from "./Bar";
import {ChartCard} from "@/components/shared-components/ChartCard";
import {useLocale} from "@/components/shared-components/locale-provider";

const labelClass = "w-32 shrink-0 sm:w-44";

/** 6 evenly spaced axis ticks from 0 up to a "nice" maximum. */
function buildTicks(max: number): number[] {
    const raw = Math.max(max, 1) / 5;
    const step =
        [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => s >= raw) ?? Math.ceil(raw);
    return Array.from({length: 6}, (_, i) => i * step);
}

export function RiskLayersBySector({sectors}: { sectors: SectorRisk[] }) {
    const {t} = useLocale();
    const top = sectors.length > 0 ? sectors.reduce((a, b) => (b.layers > a.layers ? b : a)) : undefined;
    const ticks = buildTicks(Math.max(0, ...sectors.map((s) => s.layers)));
    const axisMax = ticks[ticks.length - 1];
    const gridTicks = ticks.slice(1, -1);

    return (
        <ChartCard
            title="Risk Layers by Sector"
            description="Sectors ranked by their number of associated risk layers."
            summary={{
                label: "Top Sector",
                value: top ? `${top.name} | ${top.layers} risk layers` : "No data",
            }}
        >
            {sectors.length === 0 ? (
                <p className="py-6 text-sm text-gray-500">{t("No risk layers found.")}</p>
            ) : (
                <>
                    <ul className="flex flex-col gap-3">
                        {sectors.map((s) => (
                            <li key={s.name} className="flex items-center gap-3">
                <span className={`${labelClass} font-['Inter'] text-xs leading-4 text-gray-700`}>
                  {s.name}
                </span>
                                <div className="relative h-5 min-w-0 flex-1 overflow-hidden rounded-sm bg-zinc-100">
                                    <Bar
                                        aria-hidden="true"
                                        percent={(s.layers / axisMax) * 100}
                                        className="absolute inset-y-0 left-0 h-5 rounded-sm"
                                    />
                                    {gridTicks.map((t) => (
                                        <span
                                            key={t}
                                            aria-hidden="true"
                                            className="absolute inset-y-0 w-px bg-neutral-200"
                                            style={{left: `${(t / axisMax) * 100}%`}}
                                        />
                                    ))}
                                </div>
                                <span className="w-6 text-right font-['Inter'] text-xs font-semibold text-teal-950">
                  {s.layers}
                </span>
                            </li>
                        ))}
                    </ul>

                    <div aria-hidden="true" className="mt-3 flex items-start gap-3">
            <span className={`${labelClass} font-['Inter'] text-[10px] text-neutral-500`}>
              RISK LAYERS
            </span>
                        <div
                            className="flex min-w-0 flex-1 justify-between font-['Inter'] text-[10px] text-neutral-500">
                            {ticks.map((t) => (
                                <span key={t}>{t}</span>
                            ))}
                        </div>
                        <span className="w-6"/>
                    </div>
                </>
            )}
        </ChartCard>
    );
}
