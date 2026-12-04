"use client";

import dynamic from "next/dynamic";
import {useEffect, useMemo, useState} from "react";
import {useQueries, useQuery} from "@tanstack/react-query";
import type {Feature, MultiPolygon, Polygon} from "geojson";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import type {FilterConfig} from "@/components/shared-components/FilterBar";
import {FilterSelect} from "@/components/shared-components/FilterSelect";
import {useLocale} from "@/components/shared-components/locale-provider";
import {useMarkazShapes} from "@/hooks/use-markaz-climate";
import {useProfileReference} from "@/hooks/use-climate-profile";
import type {GovernorateProfileRisk, GovernorateRiskProfileResponse} from "@/lib/api";
import {getGovernorateRiskProfile, getGovernorateRiskYears, getRiskLayerPreviewUrl, getRootSectors} from "@/lib/api/risk-rasters";
import {getRiskLayerLegend} from "@/lib/risk-map-data";
import {toGovernorateOptions} from "@/lib/mappers/profile";

const RiskLeafletMap = dynamic(
    () => import("@/components/risk-map-components/RiskLeafletMap").then((module) => module.RiskLeafletMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-[#e8eee5]" />},
);

const DEFAULT_OPACITY = 0.8;
type RiskEntry = GovernorateProfileRisk & {year: number};
type RiskProfileForYear = {year: number; profile: GovernorateRiskProfileResponse};

function entryKey({year, layer}: RiskEntry) {
    return `${year}-${layer.id}`;
}

type RiskAlertLevel = "high" | "very-high" | null;

function riskAlertLevel(risk: RiskEntry): RiskAlertLevel {
    const englishLabel = (risk.summary.risk_label_en ?? "").toLowerCase();
    const arabicLabel = risk.summary.risk_label_ar ?? "";
    if (englishLabel.includes("very high") || arabicLabel.includes("شديد الخطورة") || arabicLabel.includes("مرتفعة جدًا")) {
        return "very-high";
    }
    if (englishLabel.includes("high") || arabicLabel === "خطر" || arabicLabel.includes("مخاطر مرتفعة")) {
        return "high";
    }

    const classNumber = risk.summary.risk_class;
    if (classNumber == null) return null;
    const classCount = risk.layer.classification?.length || 5;
    if (classCount < 2) return null;
    if (classNumber >= classCount) return "very-high";
    if (classNumber >= classCount - 1) return "high";
    return null;
}

function riskPriority(risk: RiskEntry) {
    const alertLevel = riskAlertLevel(risk);
    if (alertLevel === "very-high") return 2;
    if (alertLevel === "high") return 1;
    const classNumber = risk.summary.risk_class;
    const classCount = risk.layer.classification?.length || 5;
    return classNumber == null ? 0 : classNumber / classCount;
}

export function ProfileRiskMap({
    initialGovernorate,
    active,
}: {
    initialGovernorate: string;
    active: boolean;
}) {
    const {locale, t} = useLocale();
    const reference = useProfileReference();
    const currentYear = new Date().getFullYear();
    const [filters, setFilters] = useState({governorate: "", year: "nearest", sector: "all"});
    const [usingNearestYear, setUsingNearestYear] = useState(true);
    const [visible, setVisible] = useState<Record<string, boolean>>({});
    const [opacities, setOpacities] = useState<Record<number, number>>({});
    const [rasterErrors, setRasterErrors] = useState<Record<number, boolean>>({});

    useEffect(() => {
        if (!active || filters.governorate || !reference.data) return;
        const defaultGovernorate = reference.data.governorates.find(({code}) => code === initialGovernorate && code !== "all_egypt")
            ?? reference.data.governorates.find(({code}) => code !== "all_egypt")
            ?? reference.data.governorates[0];
        if (defaultGovernorate) setFilters((current) => ({...current, governorate: defaultGovernorate.code}));
    }, [active, filters.governorate, initialGovernorate, reference.data]);

    const sectorsQuery = useQuery({
        queryKey: ["risk-map", "root-sectors"],
        queryFn: ({signal}) => getRootSectors(signal),
        staleTime: Infinity,
    });
    const selectedSectorId = filters.sector === "all" ? undefined : Number(filters.sector);

    const years = useQuery({
        queryKey: ["governorate-risk", "years", filters.governorate, selectedSectorId ?? "all"],
        queryFn: ({signal}) => getGovernorateRiskYears(filters.governorate, signal, selectedSectorId),
        enabled: Boolean(active && filters.governorate && (filters.sector === "all" || Number.isFinite(selectedSectorId))),
        staleTime: 60_000,
    });
    const availableRiskYears = useMemo(
        () => [...(years.data?.years ?? [])].sort((a, b) => b - a),
        [years.data],
    );
    useEffect(() => {
        if (filters.year !== "nearest" || !years.isSuccess) return;
        const nearestYear = availableRiskYears.reduce<number | null>((nearest, candidate) => {
            if (nearest == null) return candidate;
            const candidateDistance = Math.abs(candidate - currentYear);
            const nearestDistance = Math.abs(nearest - currentYear);
            return candidateDistance < nearestDistance
                || (candidateDistance === nearestDistance && candidate < nearest)
                ? candidate
                : nearest;
        }, null);
        setFilters((current) => ({...current, year: nearestYear == null ? "all" : String(nearestYear)}));
    }, [availableRiskYears, currentYear, filters.year, years.isSuccess]);
    const filterConfigs = useMemo<FilterConfig[]>(() => [
        {
            id: "governorate",
            label: "Governorate",
            options: reference.data
                ? toGovernorateOptions(reference.data, locale).filter(({value}) => value !== "all_egypt")
                : [],
        },
        {
            id: "riskYear",
            label: "Year",
            options: [
                ...(filters.year === "nearest" ? [{value: "nearest", label: "Closest available year"}] : []),
                {value: "all", label: "All years"},
                ...availableRiskYears.map((year) => ({value: String(year), label: String(year)})),
            ],
        },
        {
            id: "sector",
            label: "Sector",
            options: [
                {value: "all", label: "All sectors"},
                ...(sectorsQuery.data?.sectors ?? []).map((sector) => ({
                    value: String(sector.id),
                    label: locale === "ar" ? sector.name_ar : locale === "fr" ? sector.name_fr : sector.name_en,
                })),
            ],
        },
    ], [availableRiskYears, filters.year, locale, reference.data, sectorsQuery.data]);
    const filterValues: Record<string, string> = {governorate: filters.governorate, riskYear: filters.year, sector: filters.sector};
    const handleFilterChange = (id: string, value: string | null) => {
        const nextValue = value ?? "";
        if (id === "governorate") {
            setFilters((current) => ({...current, governorate: nextValue, year: usingNearestYear ? "nearest" : current.year}));
        }
        if (id === "riskYear") {
            setUsingNearestYear(nextValue === "nearest");
            setFilters((current) => ({...current, year: nextValue || "all"}));
        }
        if (id === "sector") {
            setFilters((current) => ({...current, sector: nextValue || "all", year: usingNearestYear ? "nearest" : current.year}));
        }
    };
    const selectedRiskYears = useMemo(() => filters.year === "all"
        ? [...(years.data?.years ?? [])].sort((a, b) => a - b)
        : availableRiskYears.includes(Number(filters.year)) ? [Number(filters.year)] : [],
    [availableRiskYears, filters.year, years.data]);
    const riskQueries = useQueries({
        queries: selectedRiskYears.map((year) => ({
            queryKey: ["governorate-risk", filters.governorate, year, selectedSectorId ?? "all"],
            queryFn: ({signal}: {signal: AbortSignal}) => getGovernorateRiskProfile(filters.governorate, year, signal, selectedSectorId),
            enabled: active,
            staleTime: 60_000,
        })),
    });

    const riskProfiles = riskQueries.flatMap((query, index) => query.data
        ? [{year: selectedRiskYears[index], profile: query.data}]
        : []) as RiskProfileForYear[];
    const riskResultsComplete = riskQueries.length === selectedRiskYears.length
        && riskQueries.every((query) => query.isSuccess);
    const entries = riskProfiles.flatMap(({year, profile}) =>
        profile.risks.map((risk) => ({...risk, year})),
    );
    const topRisks = useMemo(() => [...entries]
        .sort((a, b) => riskPriority(b) - riskPriority(a)
            || (b.summary.mean_value ?? -Number.MAX_VALUE) - (a.summary.mean_value ?? -Number.MAX_VALUE)
            || a.layer.id - b.layer.id)
        .slice(0, 3), [entries]);
    const referenceProfile = riskProfiles[0]?.profile;
    const boundary = useMemo<Feature<Polygon | MultiPolygon> | undefined>(() => referenceProfile ? ({
        type: "Feature",
        properties: null,
        geometry: referenceProfile.governorate.geometry,
    }) : undefined, [referenceProfile]);
    const markazShapes = useMarkazShapes(filters.governorate);

    const groups = useMemo(() => {
        const bySector = new Map<string, {code: string; name: string; risks: RiskEntry[]}>();
        for (const risk of entries) {
            const {layer} = risk;
            const name = locale === "ar"
                ? layer.sector_name_ar || layer.sector_name_en
                : locale === "fr"
                    ? layer.sector_name_fr || layer.sector_name_en
                    : layer.sector_name_en;
            const group = bySector.get(layer.sector_code) ?? {code: layer.sector_code, name, risks: []};
            group.risks.push(risk);
            bySector.set(layer.sector_code, group);
        }
        return Array.from(bySector.values())
            .map((group) => ({
                ...group,
                risks: group.risks.sort((a, b) => a.year - b.year || a.layer.id - b.layer.id),
                years: [...new Set(group.risks.map(({year}) => year))],
                highestRisk: group.risks.reduce<RiskEntry | null>((highest, risk) => {
                    const score = risk.summary.mean_value;
                    if (score == null) return highest;
                    return highest == null || score > (highest.summary.mean_value ?? Number.NEGATIVE_INFINITY)
                        ? risk
                        : highest;
                }, null),
            }))
            .sort((a, b) => {
                const aScore = a.highestRisk?.summary.mean_value ?? Number.NEGATIVE_INFINITY;
                const bScore = b.highestRisk?.summary.mean_value ?? Number.NEGATIVE_INFINITY;
                return bScore - aScore || a.name.localeCompare(b.name, locale);
            });
    }, [entries, locale]);
    const mapLayers = entries
        .filter((risk) => visible[entryKey(risk)])
        .map(({layer}) => ({
            ...layer,
            preview_url: getRiskLayerPreviewUrl(layer.id),
        }));
    const unavailableCount = riskProfiles.reduce((sum, {profile}) => sum + profile.unavailable_layer_count, 0);
    const queryError = reference.error ?? sectorsQuery.error ?? years.error ?? riskQueries.find((query) => query.error)?.error;
    const isLoading = active && (reference.isLoading || sectorsQuery.isLoading || years.isLoading || riskQueries.some((query) => query.isLoading));
    const number = new Intl.NumberFormat(locale, {maximumFractionDigits: 2});
    const score = (value: number | null) => value == null ? "—" : number.format(value);

    function riskTitle({layer}: RiskEntry) {
        const subsector = (locale === "ar" ? layer.subsector_name_ar : layer.subsector_name_en)
            || layer.subsector_name_en || layer.subsector_code;
        const hazard = (locale === "ar" ? layer.hazard_name_ar : layer.hazard_name_en)
            || layer.hazard_name_en || layer.hazard_code;
        return [...new Set([subsector, hazard].filter(Boolean))].join(" · ") || t("Risk Index");
    }

    const retry = () => {
        if (reference.isError) void reference.refetch();
        if (sectorsQuery.isError) void sectorsQuery.refetch();
        if (years.isError) void years.refetch();
        void Promise.all(riskQueries.map((query) => query.refetch()));
    };
    const selectedGovernorate = reference.data?.governorates.find(({code}) => code === filters.governorate);
    const displayGovernorate = selectedGovernorate
        ? locale === "ar"
            ? selectedGovernorate.name_ar || selectedGovernorate.name_en
            : locale === "fr"
                ? selectedGovernorate.name_fr || selectedGovernorate.name_en
                : selectedGovernorate.name_en
        : referenceProfile?.governorate.name_en || filters.governorate;

    return (
        <section className="mt-2 grid gap-5" aria-labelledby="governorate-risk-heading">
            <div>
                <h2 id="governorate-risk-heading" className="text-xl leading-8 text-foreground">{t("Governorate Risk Profile")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    {t("Risk profile for {governorate} · {year}", {
                        governorate: displayGovernorate,
                        year: filters.year === "all"
                            ? t("All years")
                            : filters.year === "nearest"
                                ? t("Closest available year")
                                : filters.year,
                    })}
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filterConfigs.map((filter) => (
                    <FilterSelect
                        key={filter.id}
                        {...filter}
                        options={filter.options ?? []}
                        value={filterValues[filter.id] ?? ""}
                        onValueChange={handleFilterChange}
                        disabled={filter.disabled || (filter.id === "riskYear" && years.isLoading)}
                    />
                ))}
            </div>

            {years.isError && <ErrorNotice error={years.error} onRetry={retry}/>}
            {!years.isError && queryError && <ErrorNotice error={queryError} onRetry={retry}/>}
            {isLoading && <p role="status" className="text-sm text-muted-foreground">{t("Loading risk layers…")}</p>}
            {unavailableCount > 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                    {t("Coverage could not be checked for {count} published risk layers.", {count: unavailableCount})}
                </p>
            )}

            {selectedRiskYears.length > 0 && (
                <p className="text-sm text-muted-foreground">
                    {filters.year === "all"
                        ? t("Risk layers available across {count} years.", {count: selectedRiskYears.length})
                        : t("Risk data year: {year}", {year: selectedRiskYears[0]})}
                </p>
            )}
            {usingNearestYear && selectedRiskYears.length === 1 && selectedRiskYears[0] !== currentYear && (
                <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                    {t("Showing the closest available risk year to {currentYear}: {riskYear}.", {
                        currentYear,
                        riskYear: selectedRiskYears[0],
                    })}
                </p>
            )}

            {riskResultsComplete && topRisks.length > 0 && (
                <section className="grid gap-3" aria-labelledby="top-risk-indicators-heading">
                    <div>
                        <h3 id="top-risk-indicators-heading" className="text-lg font-medium text-foreground">{t("Top risk indicators")}</h3>
                        <p className="text-sm text-muted-foreground">
                            {t("Highest risk categories and scores for the selected risk filters.")}
                        </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {topRisks.map((risk) => {
                            const alertLevel = riskAlertLevel(risk);
                            const sectorName = locale === "ar"
                                ? risk.layer.sector_name_ar || risk.layer.sector_name_en
                                : locale === "fr"
                                    ? risk.layer.sector_name_fr || risk.layer.sector_name_en
                                    : risk.layer.sector_name_en;
                            const levelLabel = locale === "ar"
                                ? risk.summary.risk_label_ar || risk.summary.risk_label_en
                                : risk.summary.risk_label_en || risk.summary.risk_label_ar;
                            return (
                                <article key={entryKey(risk)} className="grid gap-3 rounded-xl border bg-card p-4 text-card-foreground">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <p className="text-xs text-muted-foreground">{sectorName}</p>
                                            <h4 className="mt-1 font-semibold">{riskTitle(risk)}</h4>
                                            <p className="mt-1 text-xs text-muted-foreground">{t("Year {year}", {year: risk.year})}</p>
                                        </div>
                                        {alertLevel && (
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${alertLevel === "very-high" ? "bg-red-100 text-red-800" : "bg-orange-100 text-orange-800"}`}>
                                                <span aria-hidden="true" className="size-2 rounded-full" style={{backgroundColor: risk.summary.risk_color}} />
                                                {t(alertLevel === "very-high" ? "Very high value" : "High value")}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                        <span className="text-muted-foreground">{t("Mean score: {score}", {score: score(risk.summary.mean_value)})}</span>
                                        <span className="inline-flex items-center gap-1.5">
                                            <span aria-hidden="true" className="size-2 rounded-full" style={{backgroundColor: risk.summary.risk_color}} />
                                            {t(levelLabel)}
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {years.isSuccess && filters.year !== "nearest" && !selectedRiskYears.length && (
                <p role="status" className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">
                    {filters.year === "all"
                        ? t("No risk years match the selected governorate and sector.")
                        : t("No risk layers are available for year {year} with these filters.", {year: filters.year})}
                </p>
            )}

            {selectedRiskYears.length > 0 && riskProfiles.length > 0 && (
                <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div className="lg:sticky lg:top-6">
                        <div className="relative isolate h-105 overflow-hidden rounded-2xl bg-[#e8eee5]">
                            <RiskLeafletMap
                                layers={mapLayers}
                                basemaps={["osm"]}
                                showBlack={false}
                                showPng
                                governorateBoundary={boundary}
                                markazShapes={markazShapes.data}
                                layerOpacities={opacities}
                                onRasterError={(id) => setRasterErrors((previous) => ({...previous, [id]: true}))}
                            />
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            {t("Choose layers in a sector to show them on the map.")}
                        </p>
                    </div>

                    <div className="grid min-w-0 gap-3">
                        {!groups.length && !isLoading && (
                            <p role="status" className="text-sm text-muted-foreground">{t("No risk layers match the selected filters.")}</p>
                        )}
                        {groups.map((group) => (
                            <details key={group.code} className="min-w-0 rounded-2xl border bg-card text-card-foreground">
                                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-4 py-4 font-semibold marker:hidden">
                                    <span>{group.name}</span>
                                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-muted-foreground">
                                        <span>{t("{count} layers · Years {years}", {count: group.risks.length, years: group.years.join(", ")})}</span>
                                        {group.highestRisk && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <span aria-hidden="true" className="size-2 rounded-full" style={{backgroundColor: group.highestRisk.summary.risk_color}} />
                                                {t("Highest score: {score}", {score: score(group.highestRisk.summary.mean_value)})}
                                                · {t((locale === "ar" ? group.highestRisk.summary.risk_label_ar : group.highestRisk.summary.risk_label_en) || group.highestRisk.summary.risk_label_en)}
                                            </span>
                                        )}
                                    </span>
                                </summary>
                                <div className="grid gap-3 border-t p-3">
                                    {group.risks.map((risk) => {
                                        const {layer, summary: statistics, markaz_summaries: markaz, year} = risk;
                                        const key = entryKey(risk);
                                        const title = riskTitle(risk);
                                        const opacity = opacities[layer.id] ?? DEFAULT_OPACITY;
                                        const canRender = layer.raster_file_exists !== false && Boolean(layer.leaflet_bounds);
                                        const riskLabel = (locale === "ar" ? statistics.risk_label_ar : statistics.risk_label_en)
                                            || statistics.risk_label_en;

                                        return (
                                            <article key={key} className="grid min-w-0 gap-3 rounded-xl border bg-background p-4">
                                                <div>
                                                    <h3 className="font-semibold">{title}</h3>
                                                    <p className="text-sm text-muted-foreground">
                                                        {t("Year {year}", {year})} · {layer.scenario || t("Historical")}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                                    <span className="font-medium">{t("Mean score: {score}", {score: score(statistics.mean_value)})}</span>
                                                    {riskLabel && (
                                                        <span className="inline-flex items-center gap-2">
                                                            <span aria-hidden="true" className="size-2.5 rounded-full" style={{backgroundColor: statistics.risk_color}} />
                                                            {t(riskLabel)}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-sm text-muted-foreground">
                                                    {t("Range")} {score(statistics.min_value)} – {score(statistics.max_value)} · {t("Median")} {score(statistics.median_value)}
                                                </p>
                                                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-3 text-sm">
                                                    <label className="flex items-center gap-2">
                                                        <input
                                                            type="checkbox"
                                                            className="size-4 accent-emerald-700"
                                                            checked={Boolean(visible[key])}
                                                            disabled={!canRender}
                                                            aria-label={`${t("Show on map")} · ${title} · ${year}`}
                                                            onChange={(event) => {
                                                                const checked = event.target.checked;
                                                                setVisible((previous) => ({...previous, [key]: checked}));
                                                                setRasterErrors((previous) => ({...previous, [layer.id]: false}));
                                                            }}
                                                        />
                                                        {t("Show on map")}
                                                    </label>
                                                    {canRender && (
                                                        <label className="flex items-center gap-2">
                                                            {t("Opacity")}
                                                            <input
                                                                type="range"
                                                                min={0}
                                                                max={100}
                                                                step={5}
                                                                value={Math.round(opacity * 100)}
                                                                className="w-24 accent-emerald-700"
                                                                aria-label={`${t("Opacity")} · ${title} · ${year}`}
                                                                onChange={(event) => {
                                                                    const value = event.target.valueAsNumber / 100;
                                                                    setOpacities((previous) => ({...previous, [layer.id]: value}));
                                                                }}
                                                            />
                                                            <span className="tabular-nums">{Math.round(opacity * 100)}%</span>
                                                        </label>
                                                    )}
                                                </div>
                                                {(!canRender || rasterErrors[layer.id]) && (
                                                    <p role="status" className="text-sm text-muted-foreground">{t("Raster preview unavailable.")}</p>
                                                )}
                                                <details className="text-sm">
                                                    <summary className="cursor-pointer font-medium">{t("Risk legend")}</summary>
                                                    <div className="mt-2"><MapLegend title={title} items={getRiskLayerLegend(layer)} /></div>
                                                </details>
                                                {markaz.length > 0 && (
                                                    <details className="text-sm">
                                                        <summary className="cursor-pointer font-medium">
                                                            {t("Markaz breakdown")} ({number.format(markaz.length)})
                                                        </summary>
                                                        <div className="mt-2 overflow-x-auto">
                                                            <table className="w-full text-start text-sm">
                                                                <thead><tr className="border-b text-start">
                                                                    <th scope="col" className="py-2 pe-3 text-start">{t("Markaz")}</th>
                                                                    <th scope="col" className="py-2 pe-3 text-start">{t("Mean score")}</th>
                                                                    <th scope="col" className="py-2 text-start">{t("Risk class")}</th>
                                                                </tr></thead>
                                                                <tbody>{markaz.map((row) => (
                                                                    <tr key={row.markaz_code} className="border-b last:border-0">
                                                                        <th scope="row" className="py-2 pe-3 text-start font-normal">
                                                                            {(locale === "ar" ? row.markaz_name_ar : row.markaz_name_en) || row.markaz_name_en || row.markaz_code}
                                                                        </th>
                                                                        <td className="py-2 pe-3 tabular-nums">{score(row.mean_value)}</td>
                                                                        <td className="py-2">{t((locale === "ar" ? row.risk_label_ar : row.risk_label_en) || row.risk_label_en || "No data")}</td>
                                                                    </tr>
                                                                ))}</tbody>
                                                            </table>
                                                        </div>
                                                    </details>
                                                )}
                                            </article>
                                        );
                                    })}
                                </div>
                            </details>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
