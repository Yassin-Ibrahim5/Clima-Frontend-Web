import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getExportReference } from "@/lib/api";
import type { YearRanges } from "@/lib/mappers/profile";
import { useProfileReference } from "./use-climate-profile";

/**
 * The years the backend has data for. Both `/profiles/governorate-v2/reference/` and
 * `/export/reference/` are documented to return `year_ranges`; the profile one is
 * tried first, and the export one is only requested if the profile one lacks it.
 * Nothing is hard-coded: if neither provides it, `ranges` stays undefined.
 */
export function useYearRanges() {
    const profile = useProfileReference();
    const profileRanges = profile.data?.year_ranges;
    const needsExport = profile.isSuccess && !profileRanges;

    const exportRef = useQuery({
        queryKey: ["export", "reference"],
        queryFn: ({ signal }) => getExportReference(signal),
        staleTime: Infinity,
        enabled: needsExport,
    });

    const ranges = useMemo<YearRanges | undefined>(() => {
        if (profileRanges) return profileRanges;
        const fromExport = exportRef.data?.year_ranges;
        return fromExport ? { historical: fromExport.historical, future: fromExport.future } : undefined;
    }, [profileRanges, exportRef.data]);

    const isUnavailable =
        needsExport && !ranges && (exportRef.isError || (exportRef.isSuccess && !exportRef.data.year_ranges));

    return {
        ranges,
        /** Both sources answered and neither had `year_ranges`. */
        isUnavailable,
        isPending: profile.isPending || (needsExport && exportRef.isPending),
        /** A request failed (as opposed to succeeding without year ranges). */
        error: profile.error ?? (needsExport && !isUnavailable ? exportRef.error : null),
        refetch: () => {
            if (profile.isError) profile.refetch();
            if (exportRef.isError) exportRef.refetch();
        },
    };
}
