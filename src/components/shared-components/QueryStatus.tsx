"use client";

import { ApiError } from "@/lib/api";
import { ActionButton } from "./ActionButton";
import {useLocale} from "@/components/shared-components/locale-provider";

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
    const {t} = useLocale();
    const message =
        error instanceof ApiError || error instanceof Error
            ? error.message
            : "Something went wrong.";

    return (
        <div
            role="alert"
            className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-900"
        >
            <span>{t(message)}</span>
            {onRetry && (
                <ActionButton type="button" variant="outline" onClick={onRetry}>
                    Try again
                </ActionButton>
            )}
        </div>
    );
}

export function CardsSkeleton() {
    return (
        <div aria-busy="true" className="mt-8 grid gap-6 lg:grid-cols-[628fr_519fr]">
            <div className="h-131.5 animate-pulse rounded-2xl bg-white/60" />
            <div className="h-131.5 animate-pulse rounded-2xl bg-white/60" />
        </div>
    );
}
