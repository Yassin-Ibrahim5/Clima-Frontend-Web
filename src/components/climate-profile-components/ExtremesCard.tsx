import {Extreme} from "@/lib/climate-profile-data";
import {ProfileCard} from "@/components/climate-profile-components/ProfileCard";
import {StatTile} from "@/components/climate-profile-components/StatTile";

export function ExtremesCard({ extremes }: { extremes: Extreme[] }) {
    return (
        <ProfileCard variant="info" title="Extremes">
            <ul className="flex flex-col gap-2.5">
                {extremes.map((e) => (
                    <li key={e.label}>
                        <StatTile className="flex-col justify-center">
                            <span className="text-base leading-6 text-gray-950">{e.label}</span>
                            <span className="text-xl font-bold leading-8 text-gray-950">{e.value}</span>
                        </StatTile>
                    </li>
                ))}
            </ul>
        </ProfileCard>
    );
}