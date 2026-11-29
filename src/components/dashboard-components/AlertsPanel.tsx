"use client";

import { Badge } from "@/components/ui/badge";
import type { AlertItem, Severity } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";
import { PanelCard } from "@/components/shared-components/ChartCard";
import {useLocale} from "@/components/shared-components/locale-provider";

const SEVERITY: Record<Severity, { label: string; className: string }> = {
    critical: { label: "Critical", className: "bg-red-200" },
    moderate: { label: "Moderate", className: "bg-amber-100" },
    low: { label: "Low", className: "bg-green-200" },
};

function SeverityBadge({ severity }: { severity: Severity }) {
    const {t} = useLocale();
    const { label, className } = SEVERITY[severity];
    return (
        <Badge
            variant="secondary"
            className={cn(
                "rounded-full border-transparent px-2.5 py-0.5 font-['Inter'] text-xs font-semibold leading-5 text-gray-950",
                className
            )}
        >
            {t(label)}
        </Badge>
    );
}

export function AlertsPanel({ alerts }: { alerts: AlertItem[] }) {
    const {t} = useLocale();
    return (
        <PanelCard title="Alerts" className="gap-5">
            {alerts.length === 0 && (
                <p className="py-2 text-sm text-gray-500">{t("No alerts for the selected filters.")}</p>
            )}
            <ul className="flex flex-col gap-5">
                {alerts.map((a) => (
                    <li key={a.id} className="flex flex-col gap-1.25">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base leading-6 text-gray-950">{a.title}</h3>
                            <SeverityBadge severity={a.severity} />
                        </div>
                        <p className="text-xs leading-5 text-gray-500">{a.description}</p>
                    </li>
                ))}
            </ul>
        </PanelCard>
    );
}

