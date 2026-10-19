import { TrendingUp } from "lucide-react";
import type { ClimateChange } from "@/lib/dashboard-data";
import { Bar } from "./Bar";
import { PanelCard } from "../shared-components/ChartCard";

export function ClimateChanges({ changes }: { changes: ClimateChange[] }) {
    return (
        <PanelCard
            title="Largest Climate Changes"
            description="Refrence Year → Projected Year"
        >
            <ul className="flex flex-col gap-5">
                {changes.map((c) => (
                    <li key={c.id}>
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-7">
                                <span className="text-base leading-6 text-gray-950">{c.governorate}</span>
                                <span className="text-xs leading-5 text-gray-500">
                  {c.from}C → {c.to}C
                </span>
                            </div>
                            <div className="flex items-center">
                <span className="grid size-8 place-items-center">
                  <TrendingUp aria-hidden="true" className="size-4 text-red-500" />
                </span>
                                <span className="text-xs font-semibold leading-5 text-red-500">
                  +{c.delta}
                </span>
                            </div>
                        </div>
                        <div aria-hidden="true" className="h-6 bg-gray-300" />
                        <Bar aria-hidden="true" percent={c.progress} tone={c.tone} />
                    </li>
                ))}
            </ul>
        </PanelCard>
    );
}