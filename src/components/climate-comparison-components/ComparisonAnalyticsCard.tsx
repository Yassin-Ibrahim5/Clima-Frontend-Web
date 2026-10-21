import {ProfileCard} from "@/components/shared-components/ProfileCard";

export function ComparisonAnalyticsCard({
    summary,
    warnings,
}: {
    summary: string;
    warnings?: string[];
}) {
    return (
        <ProfileCard variant="info" title="Analytics" description={summary}>
            {warnings && warnings.length > 0 && (
                <ul className="flex flex-col gap-2 text-xs leading-5 text-amber-800">
                    {warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                    ))}
                </ul>
            )}
        </ProfileCard>
    );
}
