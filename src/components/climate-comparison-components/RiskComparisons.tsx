"use client";

import dynamic from "next/dynamic";
import {useMemo, useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Button} from "@/components/ui/button";
import {PageHeader} from "@/components/shared-components/PageHeader";
import {MapLegend} from "@/components/shared-components/MapLegend";
import {ErrorNotice} from "@/components/shared-components/QueryStatus";
import {useLocale} from "@/components/shared-components/locale-provider";
import {getRiskLayers, getRiskLayerPreviewUrl} from "@/lib/api";
import {compareRiskLayers} from "@/lib/api/risk-rasters";
import type {RiskLayerSummary} from "@/lib/api/types";

const RiskLeafletMap = dynamic(
  () => import("@/components/risk-map-components/RiskLeafletMap").then((module) => module.RiskLeafletMap),
  {ssr: false, loading: () => <div className="h-full min-h-64 animate-pulse rounded-2xl bg-slate-100"/>},
);

type Config = {sector: string; subsector: string; year: string; layerId: string};
const EMPTY: Config = {sector: "", subsector: "", year: "", layerId: ""};
const colors = ["#22c55e", "#84cc16", "#facc15", "#f97316", "#dc2626"];

function LayerConfig({title, value, layers, onChange}: {
  title: string; value: Config; layers: RiskLayerSummary[]; onChange: (value: Config) => void;
}) {
  const sectors = [...new Map(layers.map((item) => [item.sector_code, item.sector_name_en])).entries()];
  const subsectors = [...new Map(layers.filter((item) => item.sector_code === value.sector).map((item) => [item.subsector_code, item.subsector_name_en])).entries()];
  const years = [...new Set(layers.filter((item) => item.sector_code === value.sector && item.subsector_code === value.subsector).map((item) => item.year))].sort((a,b) => a-b);
  const datasets = layers.filter((item) => item.sector_code === value.sector && item.subsector_code === value.subsector && String(item.year) === value.year);
  const selectClass = "h-10 w-full rounded-xl border border-gray-300 bg-white px-3 text-sm text-gray-900 disabled:bg-gray-100";
  const update = (patch: Partial<Config>) => onChange({...value, ...patch});
  return <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs">
    <h2 className="mb-4 text-base font-semibold text-gray-900">{title}</h2>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-xs font-medium text-gray-700">Sector
        <select className={selectClass} value={value.sector} onChange={(event) => update({sector:event.target.value, subsector:"", year:"", layerId:""})}>
          <option value="">Select sector</option>{sectors.map(([code,name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-xs font-medium text-gray-700">Subsector
        <select className={selectClass} value={value.subsector} disabled={!value.sector} onChange={(event) => update({subsector:event.target.value, year:"", layerId:""})}>
          <option value="">Select subsector</option>{subsectors.map(([code,name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-xs font-medium text-gray-700">Year
        <select className={selectClass} value={value.year} disabled={!value.subsector} onChange={(event) => update({year:event.target.value, layerId:""})}>
          <option value="">Select year</option>{years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
      </label>
      <label className="grid gap-1.5 text-xs font-medium text-gray-700">Scenario
        <select className={selectClass} value={value.layerId} disabled={!value.year} onChange={(event) => update({layerId:event.target.value})}>
          <option value="">Select scenario</option>{datasets.map((item) => <option key={item.id} value={item.id} disabled={item.raster_file_exists === false}>{item.scenario}{item.hazard_name_en ? ` · ${item.hazard_name_en}` : ""}{item.raster_file_exists === false ? " · raster unavailable" : ""}</option>)}
        </select>
      </label>
    </div>
  </section>;
}

function fmt(value: number | null | undefined, digits = 3) {
  return value == null || !Number.isFinite(value) ? "No coverage" : value.toLocaleString(undefined, {maximumFractionDigits:digits});
}

export default function RiskComparisons() {
  const {t, locale} = useLocale();
  const catalog = useQuery({queryKey:["risk-comparison", "catalog"], queryFn:({signal}) => getRiskLayers({limit:500}, signal)});
  const [a, setA] = useState<Config>(EMPTY);
  const [b, setB] = useState<Config>(EMPTY);
  const [submitted, setSubmitted] = useState<[number,number] | null>(null);
  const [rasterErrors, setRasterErrors] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState<{key:"name"|"x"|"y"|"difference"|"percent"; direction:1|-1}>({key:"name",direction:1});
  const comparison = useQuery({queryKey:["risk-comparison", submitted], enabled:!!submitted,
    queryFn:({signal}) => compareRiskLayers(submitted!, signal)});
  const layers = useMemo(() => catalog.data?.layers ?? [], [catalog.data]);
  const selected = useMemo(() => [a,b].map((config) => layers.find((layer) => String(layer.id) === config.layerId) ?? null), [a,b,layers]);
  const ready = selected.every((layer) => Boolean(layer) && layer?.raster_file_exists !== false);
  const result = comparison.data;
  const first = result?.layers[0]?.statistics;
  const second = result?.layers[1]?.statistics;
  const commonMin = result?.same_risk_metric && first && second ? Math.min(first.minimum, second.minimum) : undefined;
  const commonMax = result?.same_risk_metric && first && second ? Math.max(first.maximum, second.maximum) : undefined;
  const sharedDisplayRange = commonMin != null && commonMax != null
    ? (commonMin === commonMax ? {min:commonMin - 0.5,max:commonMax + 0.5} : {min:commonMin,max:commonMax})
    : undefined;
  const rows = useMemo(() => {
    const left = new Map((first?.governorates ?? []).map((row) => [row.code,row]));
    const right = new Map((second?.governorates ?? []).map((row) => [row.code,row]));
    const codes = new Set([...left.keys(), ...right.keys()]);
    return [...codes].map((code) => {
      const x = left.get(code), y = right.get(code);
      const difference = x?.mean != null && y?.mean != null ? y.mean - x.mean : null;
      return {code, name:locale === "ar" ? (x?.name_ar ?? y?.name_ar) : (x?.name_en ?? y?.name_en), x:x?.mean ?? null, y:y?.mean ?? null,
        difference, percent:difference != null && x?.mean ? difference / Math.abs(x.mean) * 100 : null};
    }).sort((x,y) => {
      const leftValue = x[sortBy.key], rightValue = y[sortBy.key];
      if (leftValue == null) return rightValue == null ? 0 : 1;
      if (rightValue == null) return -1;
      return (sortBy.key === "name" ? String(leftValue).localeCompare(String(rightValue)) : Number(leftValue) - Number(rightValue)) * sortBy.direction;
    });
  }, [first,second,locale,sortBy]);
  const submit = () => {
    if (!ready) return;
    setRasterErrors([]);
    setSubmitted([Number(a.layerId), Number(b.layerId)]);
  };
  const cards = [first,second];
  return <main className="mx-auto w-full min-w-0 max-w-335 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-8 lg:pt-16">
    <PageHeader title="Risk Data Comparison" subtitle="Compare published risk raster layers, their statistics, and governorate averages."/>
    {catalog.isPending && <p className="mt-5 text-sm text-gray-600" role="status">Loading available risk datasets…</p>}
    {catalog.isError && <div className="mt-5"><ErrorNotice error={catalog.error}/></div>}
    {catalog.isSuccess && layers.length === 0 && <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">No published risk datasets are available.</p>}
    {catalog.isSuccess && layers.length > 0 && layers.every((layer) => layer.raster_file_exists === false) && <p role="status" className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Published risk datasets were found, but their raster files are unavailable.</p>}
    <div className="mt-6 grid gap-4 lg:grid-cols-2">
      <LayerConfig title="Layer A" value={a} layers={layers} onChange={(next) => {setA(next); setSubmitted(null);}}/>
      <LayerConfig title="Layer B" value={b} layers={layers} onChange={(next) => {setB(next); setSubmitted(null);}}/>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button type="button" disabled={!ready || comparison.isFetching} onClick={submit} className="bg-[#1F9261] hover:bg-[#177a51]">
        {comparison.isFetching ? "Comparing…" : "Compare"}
      </Button>
      {(!ready && (a.sector || b.sector)) && <span className="text-sm text-amber-800">Select an available raster dataset for both layers.</span>}
    </div>
    {comparison.isError && <div className="mt-5"><ErrorNotice error={comparison.error}/></div>}
    {comparison.isFetching && <p className="mt-5 text-sm text-gray-600" role="status">Calculating raster and governorate statistics…</p>}
    {result && selected[0] && selected[1] && <>
      <div className="mt-8 grid gap-5 xl:grid-cols-2">
        {selected.map((layer,index) => layer && <section key={layer.id} className="min-w-0 space-y-2">
          <h2 className="text-sm font-semibold text-gray-900">{index === 0 ? "Layer A" : "Layer B"}: {layer.sector_name_en} / {layer.subsector_name_en}{layer.hazard_name_en ? ` / ${layer.hazard_name_en}` : ""} · {layer.year} · {layer.scenario}</h2>
          <div className="relative isolate h-[360px] overflow-hidden rounded-2xl bg-black">
            <RiskLeafletMap layers={[{...layer, preview_url:getRiskLayerPreviewUrl(layer.id,
              result.same_risk_metric ? sharedDisplayRange : undefined)}]} basemaps={["osm"]} showBlack={false} showPng syncGroup="risk-comparison"
              onRasterError={() => setRasterErrors((previous) => previous.includes(layer.id) ? previous : [...previous,layer.id])}/>
            {rasterErrors.includes(layer.id) && <div role="alert" className="absolute left-3 right-3 top-3 z-[1000] rounded-xl bg-red-50 p-3 text-sm text-red-800">Raster preview could not be loaded. Check that the dataset file is available.</div>}
          </div>
          <MapLegend title={`${index === 0 ? "Layer A" : "Layer B"} risk scale`} items={colors.map((defaultColor,i) => {
            const color = String(layer.classification[i]?.color ?? defaultColor);
            const stats = cards[index];
            const minimum = result.same_risk_metric && sharedDisplayRange ? sharedDisplayRange.min : stats?.minimum;
            const maximum = result.same_risk_metric && sharedDisplayRange ? sharedDisplayRange.max : stats?.maximum;
            const step = minimum != null && maximum != null ? (maximum - minimum) / 5 : 0;
            return {label:String(layer.classification[i] && typeof layer.classification[i].label_en === "string" ? layer.classification[i].label_en : `Class ${i+1}`),
              range:minimum == null || maximum == null ? "No data" : `${fmt(minimum + step*i,2)}–${fmt(i === 4 ? maximum : minimum + step*(i+1),2)}`,swatchColor:color};
          })}/>
        </section>)}
      </div>
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 text-base font-semibold text-gray-900">Raster analytics</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {cards.flatMap((stats,index) => stats ? [
            {label:`Layer ${index ? "B" : "A"} mean`,value:`${fmt(stats.mean)} ${String(selected[index]?.metadata?.unit ?? selected[index]?.metadata?.units ?? "")}`.trim()},
            {label:`Layer ${index ? "B" : "A"} min / max`,value:`${fmt(stats.minimum)} / ${fmt(stats.maximum)} ${String(selected[index]?.metadata?.unit ?? selected[index]?.metadata?.units ?? "")}`.trim()},
            {label:`Layer ${index ? "B" : "A"} standard deviation`,value:`${fmt(stats.standard_deviation)} ${String(selected[index]?.metadata?.unit ?? selected[index]?.metadata?.units ?? "")}`.trim()},
          ] : []).map((item) => <article key={item.label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-gray-500">{item.label}</p><p className="mt-1 text-lg font-semibold text-gray-900">{item.value}</p></article>)}
          <article className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-gray-600">Mean difference (B − A)</p><p className="mt-1 text-lg font-semibold">{fmt(result.mean_difference)}</p></article>
          <article className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-gray-600">Mean percentage change</p><p className="mt-1 text-lg font-semibold">{result.mean_percentage_change == null ? "Not defined" : `${fmt(result.mean_percentage_change,2)}%`}</p></article>
        </div>
        <p className="mt-3 text-xs text-gray-500">Statistics use finite, non-NoData EPSG:4326 pixels scaled to each dataset’s stored risk units. They use only the shared geographic coverage on a common grid at the coarser source resolution ({result.common_grid.pixel_size_x.toPrecision(4)}° × {result.common_grid.pixel_size_y.toPrecision(4)}°). Resampling: {result.common_grid.resampling.join(" / ")}. Governorate means use the existing polygon-mask summaries.</p>
        {!result.same_risk_metric && <p role="status" className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">These layers describe different risk metrics. Their values and mean differences are shown for reference, but should not be interpreted as a like-for-like change.</p>}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {cards.map((stats,index) => stats && <div key={index} className="rounded-xl border border-gray-100 p-4"><h3 className="mb-3 text-sm font-medium">Layer {index ? "B" : "A"} risk category share (valid pixels)</h3><div className="space-y-2">{stats.class_distribution.map((band,i) => <div key={`${band.class}-${i}`} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3 text-xs"><span>{String(band.label_en || `Class ${band.class}`)}</span><span className="text-right">{band.percent}%</span><div className="col-span-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{width:`${Math.min(100,Math.max(0,band.percent))}%`,backgroundColor:band.color || colors[i]}}/></div></div>)}</div></div>)}
        </div>
      </section>
      <section className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 p-5"><h2 className="text-base font-semibold text-gray-900">Governorate mean risk</h2><p className="mt-1 text-xs text-gray-500">Pixel-weighted mean within each governorate; missing coverage is shown explicitly.</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs text-gray-600"><tr>{([["name","Governorate"],["x","Layer A risk"],["y","Layer B risk"],["difference","Difference (B − A)"],["percent","Percentage change"]] as const).map(([key,label]) => <th key={key} className="px-4 py-3 font-semibold" aria-sort={sortBy.key === key ? (sortBy.direction === 1 ? "ascending" : "descending") : "none"}><button type="button" className="hover:text-emerald-800" onClick={() => setSortBy((current) => current.key === key ? {...current,direction:current.direction === 1 ? -1 : 1} : {key,direction:1})}>{t(label)}{sortBy.key === key ? (sortBy.direction === 1 ? " ↑" : " ↓") : ""}</button></th>)}</tr></thead><tbody className="divide-y divide-gray-100">{rows.map((row) => <tr key={row.code}><td className="px-4 py-3 font-medium">{row.name}</td><td className="px-4 py-3">{fmt(row.x)}</td><td className="px-4 py-3">{fmt(row.y)}</td><td className="px-4 py-3">{fmt(row.difference)}</td><td className="px-4 py-3">{row.percent == null ? "Not defined" : `${fmt(row.percent,2)}%`}</td></tr>)}</tbody></table></div>
      </section>
    </>}
  </main>;
}
