"use client";

import dynamic from "next/dynamic";
import {useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import type {Feature, MultiPolygon, Polygon} from "geojson";
import {FilterSelect, type FilterOption} from "@/components/shared-components/FilterSelect";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import {useLocale} from "@/components/shared-components/locale-provider";
import {useMarkazShapes} from "@/hooks/use-markaz-climate";
import type {GovernorateProfileRisk, GovernorateRiskProfileResponse} from "@/lib/api";
import {getGovernorateRiskProfile, getGovernorateRiskYears, getRiskLayerPreviewUrl} from "@/lib/api/risk-rasters";
import {getRiskLayerLegend} from "@/lib/risk-map-data";

const RiskLeafletMap = dynamic(
    () => import("@/components/risk-map-components/RiskLeafletMap").then((module) => module.RiskLeafletMap),
    {ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-[#e8eee5]" />},
);

const DEFAULT_OPACITY = 0.8;
const ALL = "__all__";

export function ProfileRiskMap({governorates, defaultGovernorate}: {governorates: FilterOption[]; defaultGovernorate: string}) {
    const {t} = useLocale();
    const [selectedGovernorate, setSelectedGovernorate] = useState("");
    const [selectedYear, setSelectedYear] = useState("");
    const governorate = selectedGovernorate || defaultGovernorate || governorates[0]?.value || "";
    const years = useQuery({
        queryKey: ["governorate-risk", "years", governorate],
        queryFn: ({signal}) => getGovernorateRiskYears(governorate, signal),
        enabled: Boolean(governorate),
    });
    const yearOptions = (years.data?.years ?? []).map((year) => ({label: String(year), value: String(year)}));
    const year = yearOptions.some(({value}) => value === selectedYear) ? selectedYear : yearOptions.at(-1)?.value ?? "";
    const profile = useQuery({
        queryKey: ["governorate-risk", governorate, year],
        queryFn: ({signal}) => getGovernorateRiskProfile(governorate, Number(year), signal),
        enabled: Boolean(governorate && year),
    });

    return (
        <section className="mt-8 grid gap-5" aria-labelledby="governorate-risk-heading">
            <h2 id="governorate-risk-heading" className="text-xl leading-8 text-foreground">{t("Governorate Risk Profile")}</h2>
            <div className="grid max-w-lg gap-3 sm:grid-cols-2">
                <FilterSelect id="risk-governorate" label="Governorate" options={governorates} value={governorate} onValueChange={(_, value) => setSelectedGovernorate(value)} disabled={!governorates.length} />
                <FilterSelect id="risk-year" label={years.isLoading ? "Year (loading...)" : "Year"} options={yearOptions} value={year} onValueChange={(_, value) => setSelectedYear(value)} disabled={!yearOptions.length} />
            </div>
            {years.isError && <ErrorNotice error={years.error} onRetry={() => void years.refetch()} />}
            {profile.isError && <ErrorNotice error={profile.error} onRetry={() => void profile.refetch()} />}
            {(years.isLoading || profile.isLoading) && <p role="status" className="text-sm text-muted-foreground">{t("Loading risk layers…")}</p>}
            {years.isSuccess && !yearOptions.length && <p className="text-sm text-muted-foreground">{t("No published risk years are available.")}</p>}
            {profile.data && <RiskProfileResults key={`${governorate}-${year}`} profile={profile.data} />}
        </section>
    );
}

function RiskProfileResults({profile}: {profile: GovernorateRiskProfileResponse}) {
    const {locale, t} = useLocale();
    const [sector, setSector] = useState(ALL);
    const [selectedScenario, setSelectedScenario] = useState(ALL);
    const [visible, setVisible] = useState<Record<number, boolean>>({});
    const [opacities, setOpacities] = useState<Record<number, number>>({});
    const [rasterErrors, setRasterErrors] = useState<Record<number, boolean>>({});
    const markazShapes = useMarkazShapes(profile.governorate.code);
    const boundary = useMemo<Feature<Polygon | MultiPolygon>>(() => ({
        type: "Feature", properties: null, geometry: profile.governorate.geometry,
    }), [profile.governorate.geometry]);

    const sectors = new Map<string, string>();
    for (const {layer} of profile.risks) {
        sectors.set(layer.sector_code, (locale === "ar" ? layer.sector_name_ar : layer.sector_name_en) || layer.sector_name_en || layer.sector_code);
    }
    const sectorRisks = profile.risks.filter(({layer}) => sector === ALL || layer.sector_code === sector);
    const scenarios = [...new Set(sectorRisks.map(({layer}) => layer.scenario).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const scenario = scenarios.includes(selectedScenario) ? selectedScenario : ALL;
    const matchingRisks = sectorRisks.filter(({layer}) => scenario === ALL || layer.scenario === scenario);
    const layers = matchingRisks.filter(({layer}) => visible[layer.id]).map(({layer}) => ({
        ...layer, preview_url: getRiskLayerPreviewUrl(layer.id),
    }));
    const number = new Intl.NumberFormat(locale, {maximumFractionDigits: 2});
    const score = (value: number | null) => value == null ? "—" : number.format(value);

    function riskTitle({layer}: GovernorateProfileRisk) {
        const subsector = (locale === "ar" ? layer.subsector_name_ar : layer.subsector_name_en) || layer.subsector_name_en || layer.subsector_code;
        const hazard = (locale === "ar" ? layer.hazard_name_ar : layer.hazard_name_en) || layer.hazard_name_en || layer.hazard_code;
        const names = [...new Set([subsector, hazard].filter(Boolean))];
        return names.join(" · ") || sectors.get(layer.sector_code) || t("Risk Index");
    }

    return (
        <>
            {profile.risks.length > 0 && (
                <div className="grid max-w-lg gap-3 sm:grid-cols-2">
                    <FilterSelect id="risk-sector" label="Sector" value={sector} onValueChange={(_, value) => {
                        const nextSector = value || ALL;
                        setSector(nextSector);
                        if (!profile.risks.some(({layer}) => layer.scenario === scenario && (nextSector === ALL || layer.sector_code === nextSector))) {
                            setSelectedScenario(ALL);
                        }
                    }} options={[
                        {value: ALL, label: "All sectors"}, ...Array.from(sectors, ([value, label]) => ({value, label})),
                    ]} />
                    <FilterSelect id="risk-scenario" label="Scenario" value={scenario} disabled={!scenarios.length} onValueChange={(_, value) => setSelectedScenario(value || ALL)} options={[
                        {value: ALL, label: "All scenarios"}, ...scenarios.map((value) => ({value, label: value.toLowerCase() === "historical" ? "Historical" : value})),
                    ]} />
                </div>
            )}
            {profile.unavailable_layer_count > 0 && <p role="status" className="text-sm text-muted-foreground">{t("Coverage could not be checked for {count} published risk layers.", {count: profile.unavailable_layer_count})}</p>}
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-6">
                    <div className="relative isolate h-105 overflow-hidden rounded-2xl bg-[#e8eee5]">
                        <RiskLeafletMap layers={layers} basemaps={["osm"]} showBlack={false} showPng
                            governorateBoundary={boundary} markazShapes={markazShapes.data} layerOpacities={opacities}
                            onRasterError={(id) => setRasterErrors((previous) => ({...previous, [id]: true}))} />
                    </div>
                </div>
                <div className="grid min-w-0 gap-4">
                    {matchingRisks.length === 0 && <p role="status" className="text-sm text-muted-foreground">{t("No risk layers match these filters.")}</p>}
                    {matchingRisks.map((risk) => {
                        const {layer, summary, markaz_summaries: markaz} = risk;
                        const title = riskTitle(risk);
                        const opacity = opacities[layer.id] ?? DEFAULT_OPACITY;
                        const canRender = layer.raster_file_exists !== false && Boolean(layer.leaflet_bounds);
                        const riskLabel = (locale === "ar" ? summary.risk_label_ar : summary.risk_label_en) || summary.risk_label_en;
                        return (
                            <article key={layer.id} className="grid min-w-0 gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
                                <div>
                                    <h3 className="font-semibold">{title}</h3>
                                    <p className="text-sm text-muted-foreground">{[sectors.get(layer.sector_code), layer.scenario].filter(Boolean).join(" · ")}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                                    <span className="font-medium">{t("Mean score: {score}", {score: score(summary.mean_value)})}</span>
                                    {riskLabel && <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-full" style={{backgroundColor: summary.risk_color}} />{t(riskLabel)}</span>}
                                </div>
                                <p className="text-sm text-muted-foreground">{t("Range")} {score(summary.min_value)} – {score(summary.max_value)} · {t("Median")} {score(summary.median_value)}</p>
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-3 text-sm">
                                    <label className="flex items-center gap-2">
                                        <input type="checkbox" className="size-4 accent-emerald-700" checked={Boolean(visible[layer.id])} disabled={!canRender}
                                            aria-label={`${t("Show on map")} · ${title} · ${layer.scenario || layer.id}`}
                                            onChange={(event) => {
                                                const checked = event.target.checked;
                                                setVisible((previous) => ({...previous, [layer.id]: checked}));
                                                setRasterErrors((previous) => ({...previous, [layer.id]: false}));
                                            }} />
                                        {t("Show on map")}
                                    </label>
                                    {canRender && <label className="flex items-center gap-2">
                                        {t("Opacity")}
                                        <input type="range" min={0} max={100} step={5} value={Math.round(opacity * 100)} className="w-24 accent-emerald-700"
                                            aria-label={`${t("Opacity")} · ${title} · ${layer.scenario || layer.id}`}
                                            onChange={(event) => {
                                                const value = event.target.valueAsNumber / 100;
                                                setOpacities((previous) => ({...previous, [layer.id]: value}));
                                            }} />
                                        <span className="tabular-nums">{Math.round(opacity * 100)}%</span>
                                    </label>}
                                </div>
                                {(!canRender || rasterErrors[layer.id]) && <p role="status" className="text-sm text-muted-foreground">{t("Raster preview unavailable.")}</p>}
                                <details className="text-sm">
                                    <summary className="cursor-pointer font-medium">{t("Risk legend")}</summary>
                                    <div className="mt-2"><MapLegend title={title} items={getRiskLayerLegend(layer)} /></div>
                                </details>
                                {markaz.length > 0 && <details className="text-sm">
                                    <summary className="cursor-pointer font-medium">{t("Markaz breakdown")} ({number.format(markaz.length)})</summary>
                                    <div className="mt-2 overflow-x-auto">
                                        <table className="w-full text-start text-sm">
                                            <thead><tr className="border-b text-start">
                                                <th scope="col" className="py-2 pe-3 text-start">{t("Markaz")}</th>
                                                <th scope="col" className="py-2 pe-3 text-start">{t("Mean score")}</th>
                                                <th scope="col" className="py-2 text-start">{t("Risk class")}</th>
                                            </tr></thead>
                                            <tbody>{markaz.map((row) => <tr key={row.markaz_code} className="border-b last:border-0">
                                                <th scope="row" className="py-2 pe-3 text-start font-normal">{(locale === "ar" ? row.markaz_name_ar : row.markaz_name_en) || row.markaz_name_en || row.markaz_code}</th>
                                                <td className="py-2 pe-3 tabular-nums">{score(row.mean_value)}</td>
                                                <td className="py-2">{t((locale === "ar" ? row.risk_label_ar : row.risk_label_en) || row.risk_label_en || "No data")}</td>
                                            </tr>)}</tbody>
                                        </table>
                                    </div>
                                </details>}
                            </article>
                        );
                    })}
                </div>
            </div>
        </>
    );
}
