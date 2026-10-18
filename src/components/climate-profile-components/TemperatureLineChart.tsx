"use client";

import type {ChartSeries} from "@/lib/climate-profile-data";
import {ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent} from "@/components/ui/chart";
import {CartesianGrid, Line, LineChart, XAxis, YAxis} from "recharts";

const Y_TICKS = [0, 10, 20, 30, 40];
const tick = {fontSize: 12, fill: "var(--muted-foreground)"};

export function ChartKey({series}: { series: ChartSeries[] }) {
    return (
        <ul className="flex items-center gap-1.25">
            {series.map((s) => (
                <li key={s.key} className="flex items-center gap-2">
                    <span className="text-xs leading-5 text-gray-500">{s.label}</span>
                    <span
                        aria-hidden="true"
                        className="h-0.5 w-4"
                        style={{backgroundColor: s.color}}
                    />
                </li>
            ))}
        </ul>
    );
}

interface TemperatureLineChartProps<T extends Record<string, string | number>> {
    data: T[];
    xKey: Extract<keyof T, string>;
    series: ChartSeries[];
    showKey?: boolean;
}

export function TemperatureLineChart<T extends Record<string, string | number>>({
                                                                                    data,
                                                                                    xKey,
                                                                                    series,
                                                                                    showKey
                                                                                }: TemperatureLineChartProps<T>) {
    const config: ChartConfig = Object.fromEntries(series.map((s) => [s.key, {label: s.label, color: s.color}]));

    return (
        <div>
            <ChartContainer config={config} className="aspect-auto h-90 w-full">
                <LineChart data={data} margin={{top: 8, right: 8, bottom: 0, left: 0}}>
                    <CartesianGrid vertical={false} stroke="var(--border)"/>
                    <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={12} tick={tick}/>
                    <YAxis
                        domain={[0, 40]}
                        ticks={Y_TICKS}
                        width={32}
                        tickLine={false}
                        axisLine={false}
                        tick={tick}
                    />
                    <ChartTooltip content={<ChartTooltipContent/>}/>
                    {series.map((s) => (
                        <Line key={s.key}
                              type="monotone"
                              dataKey={s.key}
                              stroke={`var(--${s.key})`}
                              strokeWidth={2}
                              dot={false}/>
                    ))}
                </LineChart>
            </ChartContainer>
            {showKey && <ChartKey series={series}/>}
        </div>
    );
}