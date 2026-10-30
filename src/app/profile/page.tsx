"use client";

import Link from "next/link";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/shared-components/PageHeader";

const ROLE_LABELS = {
    super_admin: "Super Admin",
    admin: "Admin",
    staff: "Staff",
} as const;

export default function ProfilePage() {
    const { data: user, isPending, isError } = useCurrentUser();

    if (isPending) {
        return <main className="mx-auto max-w-4xl px-4 py-16 text-gray-600">Loading profile…</main>;
    }

    if (isError || !user) {
        return (
            <main className="mx-auto max-w-lg px-6 py-20 text-center">
                <h1 className="text-2xl font-semibold text-gray-950">Sign in to view your profile</h1>
                <Link href="/login" className="mt-6 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                    Go to sign in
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
                        {ROLE_LABELS[user.role]}
                    </span>
                </div>
                <dl className="mt-6 grid gap-6 sm:grid-cols-2">
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">First name</dt>
                        <dd className="mt-1 text-gray-900">{user.first_name || "Not provided"}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Last name</dt>
                        <dd className="mt-1 text-gray-900">{user.last_name || "Not provided"}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Email</dt>
                        <dd className="mt-1 break-all text-gray-900">{user.email || "Not provided"}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Account status</dt>
                        <dd className="mt-1 text-gray-900">{user.is_active ? "Active" : "Inactive"}</dd>
                    </div>
                    <div>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Member since</dt>
                        <dd className="mt-1 text-gray-900">{new Date(user.date_joined).toISOString().slice(0, 10)}</dd>
                    </div>
                </dl>
            </section>
        </main>
    );
}
