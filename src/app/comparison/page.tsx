"use client";
import React, {useState} from "react";
import ClimateComparisons from "@/components/climate-comparison-components/ClimateComparisons";
import RiskComparisons from "@/components/climate-comparison-components/RiskComparisons";
import {Button} from "@/components/ui/button";

export default function ComparisonPage() {
    const [mode, setMode] = useState<"climate" | "risk">("climate");
    return <>
        <div className="mx-auto flex w-full max-w-335 gap-2 px-4 pt-5 sm:px-6 lg:pl-8" role="tablist" aria-label="Comparison type">
            <Button role="tab" aria-selected={mode === "climate"} variant={mode === "climate" ? "default" : "outline"} onClick={() => setMode("climate")}>Climate Data</Button>
            <Button role="tab" aria-selected={mode === "risk"} variant={mode === "risk" ? "default" : "outline"} onClick={() => setMode("risk")}>Risk Data</Button>
        </div>
        {mode === "climate" ? <ClimateComparisons key="climate"/> : <RiskComparisons key="risk"/>}
    </>;
}
