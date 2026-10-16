import { useId } from "react";
import { Card, CardContent } from "@/components/ui/card";

export interface LegendItem {
    label: string;
    range: string;
    color: string;
}

export interface MapLegendProps {
    title?: string;
    items: LegendItem[];
}

export function MapLegend({
                              title = "Climate Metric Legend",
                              items
                          }: MapLegendProps) {
    const titleId = useId();

    return (
        <Card
            role="region"
            aria-labelledby={titleId}
            className="gap-0 rounded-2xl border-gray-500 bg-gray-50 px-5 py-6 shadow-none"
        >
            <CardContent className="p-0">
                <h2
                    id={titleId}
                    className="border-b border-gray-400 pb-3 text-base font-medium text-gray-950"
                >
                    {title}
                </h2>
                <ul className="mt-4 flex flex-col gap-3">
                    {items.map((item) => (
                        <li
                            key={item.label}
                            className="flex items-center justify-between gap-3 text-base text-gray-950"
                        >
              <span>
                {item.label}: {item.range}
              </span>
                            <span
                                aria-hidden="true"
                                className="h-5 w-6 shrink-0 rounded-full"
                                style={{ backgroundColor: item.color }}
                            />
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}