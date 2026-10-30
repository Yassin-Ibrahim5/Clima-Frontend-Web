"use client";

import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/api/auth";

export const CURRENT_USER_QUERY_KEY = ["auth", "me"] as const;

export function useCurrentUser() {
    return useQuery({
        queryKey: CURRENT_USER_QUERY_KEY,
        queryFn: ({ signal }) => getMe(signal),
        retry: false,
        staleTime: 30_000,
    });
}
