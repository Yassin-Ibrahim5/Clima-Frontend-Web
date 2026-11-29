"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, LoaderCircle } from "lucide-react";
import { getCsrfCookie, login } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { CURRENT_USER_QUERY_KEY } from "@/hooks/use-current-user";
import {useLocale} from "@/components/shared-components/locale-provider";

export default function LoginPage() {
    const {t} = useLocale();
    const router = useRouter();
    const queryClient = useQueryClient();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setErrorMessage(null);
        setIsSubmitting(true);
        try {
            await getCsrfCookie();
            const response = await login({ username, password });
            queryClient.setQueryData(CURRENT_USER_QUERY_KEY, response.user);
            router.replace(response.user.can_upload ? "/upload" : "/");
        } catch (error) {
            setErrorMessage(error instanceof ApiError ? t(error.message) : t("Could not sign in. Please try again."));
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="mx-auto flex min-h-[75vh] w-full max-w-md items-center px-4 py-10">
            <section className="w-full rounded-3xl border border-emerald-900/10 bg-white p-7 shadow-xl sm:p-9">
                <div className="mb-7 grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
                    <KeyRound aria-hidden="true" className="size-7" />
                </div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-800">{t("ECIP access")}</p>
                <h1 className="mt-2 text-3xl font-semibold text-gray-950">{t("Sign in")}</h1>
                <p className="mt-2 text-sm leading-6 text-gray-600">{t("Use your ECIP account to access data uploads and administration.")}</p>

                <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
                    <label className="block space-y-2 text-sm font-medium text-gray-800">
                        {t("Username")}
                        <input
                            autoComplete="username"
                            className="h-11 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
                            name="username"
                            onChange={(event) => setUsername(event.target.value)}
                            required
                            value={username}
                        />
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-gray-800">
                        {t("Password")}
                        <input
                            autoComplete="current-password"
                            className="h-11 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20"
                            name="password"
                            onChange={(event) => setPassword(event.target.value)}
                            required
                            type="password"
                            value={password}
                        />
                    </label>
                    {errorMessage && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>}
                    <button
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isSubmitting}
                        type="submit"
                    >
                        {isSubmitting && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                        {isSubmitting ? t("Signing in…") : t("Sign in")}
                    </button>
                </form>
            </section>
        </main>
    );
}
