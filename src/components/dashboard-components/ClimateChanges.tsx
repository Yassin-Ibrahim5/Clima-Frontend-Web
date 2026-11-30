"use client";

import {TrendingDown, TrendingUp} from "lucide-react";
import type {ClimateChange} from "@/lib/dashboard-data";
import {Bar} from "./Bar";
import {PanelCard} from "@/components/shared-components/ChartCard";
import {useLocale} from "@/components/shared-components/locale-provider";

const withUnit = (n: number, unit: string) =>
    /^[°%]/.test(unit) ? `${n}${unit}` : `${n} ${unit}`;
const signed = (n: number) => `${n >= 0 ? "+" : ""}${n}`;

interface ClimateChangesProps {
    changes: ClimateChange[];
    description: string;
    baselineUnavailable?: boolean;
    isLoading?: boolean;
}

export function ClimateChanges({
                                   changes,
                                   description = "Reference Year → Projected Year",
                                   baselineUnavailable = false,
                                   isLoading = false,
                               }: ClimateChangesProps) {
    const {t} = useLocale();
    return (
        <PanelCard
            title="Largest Climate Changes"
            description={description}
        >
            {baselineUnavailable ? (
                    <p className="py-6 text-sm text-gray-500">
                        {t("Historical data is unavailable for this metric and reference year. Choose a reference year with data to compare climate changes.")}
                    </p>
                ) : isLoading ? (
                    <p className="py-6 text-sm text-gray-500">{t("Loading climate changes…")}</p>
                ) : changes.length === 0 ? (
                    <p className="py-6 text-sm text-gray-500">{t("No data for the selected year")}</p>
                ) :
                (<ul className="flex flex-col gap-5">
                    {changes.map((c) => {
                        const unit = c.unit ?? "C";
                        const Trend = c.delta >= 0 ? TrendingUp : TrendingDown;
                        return (
                            <li key={c.id}>
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-7">
                                        <span className="text-base leading-6 text-gray-950">{c.governorate}</span>
                                        <span className="text-xs leading-5 text-gray-500">
                      {withUnit(c.from, unit)} → {withUnit(c.to, unit)}
                    </span>
                                    </div>
                                    <div className="flex items-center">
                    <span className="grid size-8 place-items-center">
                      <Trend aria-hidden="true" className="size-4 text-red-500" />
                    </span>
                                        <span className="text-xs font-semibold leading-5 text-red-500">
                      {signed(c.delta)}
                    </span>
                                    </div>
                                </div>
                                <div aria-hidden="true" className="h-6 bg-gray-300" />
                                <Bar aria-hidden="true" percent={c.progress} tone={c.tone} />
                            </li>
                        );
                    })}
                </ul>)
            }
        </PanelCard>
    );
}
