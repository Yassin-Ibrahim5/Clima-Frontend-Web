"use client";

import {ProfileCard} from "@/components/shared-components/ProfileCard";
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import type {ClimateVariableRow} from "@/lib/climate-profile-data";
import {useLocale} from "@/components/shared-components/locale-provider";

const headClass = "h-12 px-4 text-sm font-semibold text-gray-500";
const cellClass = "p-4 text-sm font-medium text-foreground";

export function TechnicalOverviewCard({rows} : {rows: ClimateVariableRow[]}) {
    const {t} = useLocale();
    return (
        <ProfileCard
            variant="info"
            title="Technical Overview"
            className="gap-5 p-5"
            titleClassName="text-2xl leading-9 text-foreground">
            {/* Scrolls vertically; the container override keeps the sticky header working. */}
            <div className="max-h-96 border-y overflow-auto border-gray-500 [scrollbar-color:var(--color-gray-500)_transparent] scrollbar-thin **:data-[slot=table-container]:overflow-visible">
                <Table>
                    <TableCaption className="sr-only">
                        Base and future values for each climate variable
                    </TableCaption>
                    <TableHeader className="sticky top-0 bg-gray-50 z-10">
                        <TableRow className="border-b border-gray-500 hover:bg-transparent transition-all">
                            <TableHead className={`${headClass} w-36`}>{t("Climate Variable")}</TableHead>
                            <TableHead className={headClass}>{t("Base")}</TableHead>
                            <TableHead className={headClass}>{t("Future")}</TableHead>
                            <TableHead className={headClass}>{t("Percentage")}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((r) => (
                            <TableRow key={r.variable} className="border-gray-300 hover:bg-transparent transition-all">
                                <TableCell className={cellClass}>{r.variable}</TableCell>
                                <TableCell className={cellClass}>{r.base}</TableCell>
                                <TableCell className={cellClass}>{r.future}</TableCell>
                                <TableCell className={`${cellClass} text-right font-normal`}>{r.change}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </ProfileCard>
    )
}
