"use client";

import {SectorOption} from "@/lib/risk-map-data";
import {useId} from "react";
import {Button} from "@/components/ui/button";
import {Toggle} from "@/components/ui/toggle";

const chipClass =
    "h-10 w-full min-w-0 justify-center rounded-2xl border border-gray-500 bg-gray-50 px-3 py-2 text-xs font-normal text-gray-950 shadow-none hover:bg-gray-50 hover:text-gray-950 aria-pressed:bg-green-400 aria-pressed:hover:bg-green-400 data-[state=on]:bg-green-400 data-pressed:bg-green-400 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

interface SectorFilterProps {
    sectors: SectorOption[];
    selected: string[];
    onChange: (selected: string[]) => void;
}

export function SectorFilter({sectors, selected, onChange}: SectorFilterProps) {
    const labelId = useId();
    const toggle = (id: string, pressed: boolean) =>
        onChange(pressed ? [...selected, id] : selected.filter((s) => s !== id));

    return (
        <div className="flex flex-col gap-1.25" role="group" aria-labelledby={labelId}>
            <div className="flex items-end justify-between">
                <span className="text-base leading-6 text-black">
                    Sectors
                </span>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onChange([])}
                    className={`h-auto p-0 text-[0.625rem] font-normal leading-4 text-black hover:bg-transparent hover:underline`}
                >
                    Clear all
                </Button>
            </div>

            <ul className="grid grid-cols-2 gap-x-4 gap-y-7.5 px-3 py-2.5">
                {sectors.map((s) => (
                    <li key={s.id}>
                        <Toggle
                            pressed={selected.includes(s.id)}
                            onPressedChange={(pressed: boolean) => toggle(s.id, pressed)}
                            className={chipClass}
                        >
                            {s.label}
                        </Toggle>
                    </li>
                ))}
            </ul>
        </div>
    );
}