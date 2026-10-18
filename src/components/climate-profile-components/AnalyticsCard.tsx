import {SeasonStat} from "@/lib/climate-profile-data";
import {ProfileCard} from "@/components/climate-profile-components/ProfileCard";
import {StatTile} from "@/components/climate-profile-components/StatTile";
import {TrendingUp} from "lucide-react";

export function AnalyticsCard({summary, seasons}: { summary: string; seasons: SeasonStat[] }) {
    return (
        <ProfileCard variant="info" title="Analytics" description={summary}>
            <ul className="flex flex-col gap-3">
                {seasons.map((s) => (
                    <li key={s.name}>
                        <StatTile className="items-center justify-between gap-3">
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-base leading-6 text-gray-950">{s.name}</span>
                                    <span className="text-xs leading-5 text-emerald-600">{s.months}</span>
                                </div>
                                <p className="text-xs leading-5 text-gray-500">From {s.from}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-xl font-bold leading-8 text-gray-950">{s.value}</span>
                                <span
                                    className="flex items-center gap-0.5 text-xs font-semibold leading-5 text-red-500">
                  <TrendingUp aria-hidden="true" className="size-4"/>
                                    {s.change}
                </span>
                            </div>
                        </StatTile>
                    </li>
                ))}
            </ul>
        </ProfileCard>
    )
}