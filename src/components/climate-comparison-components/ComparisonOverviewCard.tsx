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
import type {ComparisonOverviewRow} from "@/lib/mappers/comparison";

const headClass = "h-12 px-4 text-sm font-semibold text-gray-500";
const cellClass = "p-4 text-sm font-medium text-foreground";

export function ComparisonOverviewCard({rows}: {rows: ComparisonOverviewRow[]}) {
    return (
        <ProfileCard
            variant="info"
            title="Technical Overview"
            className="gap-5 p-5"
            titleClassName="text-2xl leading-9 text-foreground"
        >
            <div className="max-h-96 border-y overflow-auto border-gray-500 [scrollbar-color:var(--color-gray-500)_transparent] scrollbar-thin **:data-[slot=table-container]:overflow-visible">
                <Table>
                    <TableCaption className="sr-only">
                        Average, minimum, maximum and record count for each compared side
                    </TableCaption>
                    <TableHeader className="sticky top-0 bg-gray-50 z-10">
                        <TableRow className="border-b border-gray-500 hover:bg-transparent transition-all">
                            <TableHead className={`${headClass} w-40`}>Climate Variable</TableHead>
                            <TableHead className={headClass}>Average</TableHead>
                            <TableHead className={headClass}>Minimum</TableHead>
                            <TableHead className={headClass}>Max</TableHead>
                            <TableHead className={`${headClass} text-right`}>Number of records</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows.map((r) => (
                            <TableRow key={r.label} className="border-gray-300 hover:bg-transparent transition-all">
                                <TableCell className={cellClass}>{r.label}</TableCell>
                                <TableCell className={cellClass}>{r.average}</TableCell>
                                <TableCell className={cellClass}>{r.minimum}</TableCell>
                                <TableCell className={cellClass}>{r.maximum}</TableCell>
                                <TableCell className={`${cellClass} text-right font-normal`}>{r.records}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </ProfileCard>
    );
}
