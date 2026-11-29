"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { getCsrfCookie, logout } from "@/lib/api/auth";
import { CURRENT_USER_QUERY_KEY } from "@/hooks/use-current-user";
import {useLocale} from "@/components/shared-components/locale-provider";

export default function LogoutPage() {
    const {t} = useLocale();
    const router = useRouter();
    const queryClient = useQueryClient();
    const started = useRef(false);

    useEffect(() => {
        if (started.current) return;
        started.current = true;
        void (async () => {
            try {
                await getCsrfCookie();
                await logout();
            } catch {
                // Clear the client state even if the server session has expired.
            } finally {
                queryClient.removeQueries({ queryKey: CURRENT_USER_QUERY_KEY });
                router.replace("/login");
            }
        })();
    }, [queryClient, router]);

    return <main className="mx-auto max-w-3xl px-6 py-16 text-center text-gray-600">{t("Signing out…")}</main>;
}
