"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface LayerPickerProps<T extends string> {
    layers: { id: T; label: string }[];
    /** Currently selected layer ids. */
    value: T[];
    onValueChange: (value: T[]) => void;
    title?: string;
    allowEmpty?: boolean;
}

/** Multi-select layer list with optional support for an empty selection. */
export function LayerPicker<T extends string>({
                                                  layers,
                                                  value,
                                                  onValueChange,
                                                  title = "Climate Map Layers",
                                                  allowEmpty = false,
                                              }: LayerPickerProps<T>) {
    const uid = useId();
    const titleId = `${uid}-title`;

    const toggle = (id: T, checked: boolean) =>
        // Keep the original list order so the result is stable.
        onValueChange(layers.map((l) => l.id).filter((l) => (l === id ? checked : value.includes(l))));

    return (
        <Card className="gap-0 rounded-[15px] border-0 bg-[#13583B] px-3 py-5 shadow-none ring-0 sm:px-4">
            <CardContent className="px-0">
                <h2
                    id={titleId}
                    className="mb-5 border-b border-white/80 pb-5 text-center font-['Outfit'] text-base font-medium text-white"
                >
                    {title}
                </h2>
                <div role="group" aria-labelledby={titleId} className="flex flex-col gap-3">
                    {layers.map((layer) => {
                        const checked = value.includes(layer.id);
                        const isLast = !allowEmpty && checked && value.length === 1;
                        return (
                            <label
                                key={layer.id}
                                title={isLast ? "At least one layer must stay selected" : undefined}
                                className={`group flex items-center gap-2 rounded-[10px] bg-white px-2.5 py-1.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-[#13583B] ${
                                    isLast ? "cursor-not-allowed opacity-80" : "cursor-pointer"
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    name={`${uid}-${layer.id}`}
                                    checked={checked}
                                    disabled={isLast}
                                    onChange={(e) => toggle(layer.id, e.target.checked)}
                                    className="sr-only"
                                />
                                <span
                                    aria-hidden="true"
                                    className="m-1 grid size-6 shrink-0 place-items-center rounded-md border border-[#6C737F] text-white transition-colors group-has-[:checked]:border-[#1B8354] group-has-[:checked]:bg-[#1B8354]"
                                >
                  <Check className="size-4 scale-0 transition-transform group-has-[:checked]:scale-100" />
                </span>
                                <span className="font-['Outfit'] text-base font-medium leading-6 text-[#1F2A37]">
                  {layer.label}
                </span>
                            </label>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}