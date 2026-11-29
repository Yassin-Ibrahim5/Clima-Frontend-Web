"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/shared-components/PageHeader";
import { changePassword } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {useLocale} from "@/components/shared-components/locale-provider";

const ROLE_LABELS = {
    super_admin: "Super Admin",
    admin: "Admin",
    staff: "Staff",
} as const;

export default function ProfilePage() {
    const {t} = useLocale();
    const { data: user, isPending, isError } = useCurrentUser();
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const changePasswordMutation = useMutation({
        mutationFn: changePassword,
        onSuccess: () => {
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordError(null);
        },
        onError: (error) => {
            setPasswordError(error instanceof ApiError ? t(error.message) : t("Could not change your password."));
        },
    });

    function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPasswordError(null);
        if (newPassword !== confirmPassword) {
            setPasswordError(t("The new passwords do not match."));
            return;
        }
        changePasswordMutation.mutate({
            current_password: currentPassword,
            new_password: newPassword,
            confirm_password: confirmPassword,
        });
    }

    if (isPending) {
        return <main className="mx-auto max-w-4xl px-4 py-16 text-gray-600">{t("Loading profile…")}</main>;
    }

    if (isError || !user) {
        return (
            <main className="mx-auto max-w-lg px-6 py-20 text-center">
                <h1 className="text-2xl font-semibold text-gray-950">{t("Sign in to view your profile")}</h1>
                <Link href="/login" className="mt-6 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                    {t("Go to sign in")}
                </Link>
            </main>
        );
    }

    const displayName = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username;

    return (
        <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <PageHeader title="My profile" subtitle="Your ECIP account information and access level." />
            <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-6">
                    <div>
                        <h2 className="text-2xl font-semibold text-gray-950">{displayName}</h2>
                        <p className="mt-1 text-sm text-gray-600">@{user.username}</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-800">
                        {t(ROLE_LABELS[user.role])}
                    </span>
                </div>
                <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t("First name")}</dt>
                        <dd className="mt-1 text-gray-900">{user.first_name || t("Not provided")}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t("Last name")}</dt>
                        <dd className="mt-1 text-gray-900">{user.last_name || t("Not provided")}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t("Email")}</dt>
                        <dd className="mt-1 break-all text-gray-900">{user.email || t("Not provided")}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t("Account status")}</dt>
                        <dd className="mt-1 text-gray-900">{user.is_active ? t("Active") : t("Inactive")}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">{t("Member since")}</dt>
                        <dd className="mt-1 text-gray-900">{new Date(user.date_joined).toISOString().slice(0, 10)}</dd>
                    </div>
                </dl>
            </section>

            <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="text-xl font-semibold text-gray-950">{t("Change password")}</h2>
                <p className="mt-1 text-sm text-gray-600">{t("Enter your current password and choose a new one.")}</p>
                <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handlePasswordChange}>
                    <label className="block space-y-2 text-sm font-medium text-gray-800 sm:col-span-2">
                        {t("Current password")}
                        <input autoComplete="current-password" className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setCurrentPassword(event.target.value)} required type="password" value={currentPassword} />
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-gray-800">
                        {t("New password")}
                        <input autoComplete="new-password" className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" minLength={8} onChange={(event) => setNewPassword(event.target.value)} required type="password" value={newPassword} />
                    </label>
                    <label className="block space-y-2 text-sm font-medium text-gray-800">
                        {t("Confirm new password")}
                        <input autoComplete="new-password" className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" minLength={8} onChange={(event) => setConfirmPassword(event.target.value)} required type="password" value={confirmPassword} />
                    </label>
                    {passwordError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2">{passwordError}</p>}
                    {changePasswordMutation.isSuccess && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 sm:col-span-2">{t("Password changed successfully.")}</p>}
                    <div className="sm:col-span-2">
                        <button className="h-10 rounded-xl bg-emerald-800 px-5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" disabled={changePasswordMutation.isPending} type="submit">
                            {changePasswordMutation.isPending ? t("Updating…") : t("Update password")}
                        </button>
                    </div>
                </form>
            </section>
        </main>
    );
}
