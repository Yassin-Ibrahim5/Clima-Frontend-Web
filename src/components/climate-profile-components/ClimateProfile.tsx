"use client";

import {
    ANALYTICS_SUMMARY,
    ANNUAL_SERIES,
    ANNUAL_TEMPERATURE,
    EXTREMES,
    FILTERS,
    MONTHLY_SERIES,
    MONTHLY_TEMPERATURE,
    SEASONS,
    TECHNICAL_OVERVIEW,
    YEAR_OPTIONS
} from "@/lib/climate-profile-data";
import React, {useState} from "react";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {ActionButton} from "@/components/shared-components/ActionButton";
import {Download} from "lucide-react";
import {FilterBar} from "@/components/shared-components/FilterBar";
import {PeriodRange} from "@/components/climate-profile-components/PeriodRange";
import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {TemperatureLineChart} from "@/components/climate-profile-components/TemperatureLineChart";
import {AnalyticsCard} from "@/components/climate-profile-components/AnalyticsCard";
import {TechnicalOverviewCard} from "@/components/climate-profile-components/TechnicalOverviewCard";
import {ExtremesCard} from "@/components/climate-profile-components/ExtremesCard";

const PERIOD_SUBTITLE = "Referenced Period - Projected Period";
const initialFilters: Record<string, string | null> = Object.fromEntries(
    FILTERS.map((f) => [f.id, ""])
);

type PeriodKey = keyof typeof initialPeriods;

const initialPeriods: Record<"reference" | "projected", { from: string | null, to: string | null }> = {
    reference: {from: "1900", to: "1900"},
    projected: {from: "1900", to: "1900"},
};


export default function ClimateProfile() {
    const [filters, setFilters] = useState<Record<string, string | null>>(initialFilters);
    const [periods, setPeriods] = useState(initialPeriods);

    const handleFilterChange = (id: string, value: string | null) => {
        setFilters((prev) => ({
            ...prev,
            [id]: value
        }));
    }

    const handlePeriodChange = (key: PeriodKey) => (part: "from" | "to", value: string | null) =>
        setPeriods((prev) => ({...prev, [key]: {...prev[key], [part]: value}}));

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        // TODO: Implement form submission logic
    };

    return (
        <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
            <PageHeader
                title={"Climate Profile"}
                subtitle="An overview of regional climate patterns, historical trends, and project changes across governorates."
                action={
                    <ActionButton variant="outline" icon={Download} className="w-fit">
                        Export
                    </ActionButton>
                }
            />
            <FilterBar
                filters={FILTERS}
                values={filters}
                onChange={handleFilterChange}
                onSubmit={handleSubmit}
            />
            <div className="mt-6 flex flex-wrap gap-6">
                <PeriodRange
                    id={"reference"}
                    label={"Reference Period"}
                    options={YEAR_OPTIONS}
                    {...periods.reference}
                    onChange={handlePeriodChange("reference")}
                />
                <PeriodRange
                    id="projected"
                    label="Projected Period"
                    options={YEAR_OPTIONS}
                    {...periods.projected}
                    onChange={handlePeriodChange("projected")}
                />
            </div>

            <div className="mt-8 flex flex-col gap-8">
                <div className="grid gap-6 lg:grid-cols-[628fr_519fr]">
                    <ProfileCard title="Average temperature per month" description={PERIOD_SUBTITLE}>
                        <TemperatureLineChart
                            data={MONTHLY_TEMPERATURE}
                            xKey="month"
                            series={MONTHLY_SERIES}/>
                    </ProfileCard>
                    <AnalyticsCard summary={ANALYTICS_SUMMARY} seasons={SEASONS}/>
                </div>

                <div className="grid gap-4 lg:grid-cols-[760fr_384fr]">
                    <TechnicalOverviewCard rows={TECHNICAL_OVERVIEW}/>
                    <ExtremesCard extremes={EXTREMES}/>
                </div>

                <ProfileCard title={"Historical Annual Analysis"} description={PERIOD_SUBTITLE}>
                    <TemperatureLineChart
                        data={ANNUAL_TEMPERATURE}
                        xKey="year"
                        series={ANNUAL_SERIES}/>
                </ProfileCard>
            </div>
        </main>
    );
}