"use client";

import {useId} from "react";
import {Card, CardContent} from "@/components/ui/card";
import {Label} from "@/components/ui/label";
import {RadioGroup, RadioGroupItem} from "@/components/ui/radio-group";

export interface LayerOption {
    id: string;
    label: string;
}

export interface LayerPickerProps {
    layers: LayerOption[];
    value?: string;
    onValueChange: (value: string | null) => void;
}

export function LayerPicker({
    layers,
    value,
    onValueChange} : LayerPickerProps) {
    const uid = useId();
    const titleId = `${uid}-title`;
    return (
        <Card className="gap-0 rounded-[15px] border-0 bg-[#13583b] px-3 py-5 shadow-none sm:px-4">
            <CardContent className="p-0">
                <h2
                    id={titleId}
                    className="mb-5 border-b border-white/80 pb-5 text-center font-['Outfit'] text-base font-medium text-white"
                >
                    Climate Map Layers
                </h2>
                <RadioGroup
                    value={value}
                    onValueChange={onValueChange}
                    aria-labelledby={titleId}
                    className="gap-3"
                >
                    {layers.map((layer) => {
                        const itemId = `${uid}-${layer.id}`;
                        return (
                            <Label
                                key={layer.id}
                                htmlFor={itemId}
                                className="cursor-pointer gap-2 rounded-[10px] bg-white px-2.5 py-1.5 font-['Outfit'] text-base font-medium leading-6 text-[#1F2A37] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-[#13583B]"
                            >
                                <RadioGroupItem
                                    id={itemId}
                                    value={layer.id}
                                    className="m-1 size-6 shrink-0 border-[#6C737F] text-[#1B8354] shadow-none focus-visible:border-[#1B8354] focus-visible:ring-0 data-[state=checked]:border-[#1B8354] dark:bg-transparent [&_svg]:size-[18px] [&_svg]:fill-[#1B8354] [&_svg]:stroke-0"
                                />
                                {layer.label}
                            </Label>
                        );
                    })}
                </RadioGroup>
            </CardContent>
        </Card>
    )
}