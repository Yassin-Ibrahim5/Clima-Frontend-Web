"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import { createUser, getUsers, updateUserStatus } from "@/lib/api/auth";
import { RoleGate } from "@/components/shared-components/role-gate";
import { PageHeader } from "@/components/shared-components/PageHeader";
import {useLocale} from "@/components/shared-components/locale-provider";

const ROLE_LABELS = {
    super_admin: "Super Admin",
    admin: "Admin",
    staff: "Staff",
} as const;

function AdminUsersContent() {
    const {t} = useLocale();
    const queryClient = useQueryClient();
    const [username, setUsername] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<"super_admin" | "admin" | "staff">("admin");
    const [formError, setFormError] = useState<string | null>(null);
    const usersQuery = useQuery({
        queryKey: ["auth", "users"],
        queryFn: ({ signal }) => getUsers(signal),
        retry: false,
    });
    const createUserMutation = useMutation({
        mutationFn: createUser,
        onSuccess: async () => {
            setUsername("");
            setFirstName("");
            setLastName("");
            setEmail("");
            setPassword("");
            setRole("admin");
            setFormError(null);
            await queryClient.invalidateQueries({ queryKey: ["auth", "users"] });
        },
        onError: (error) => {
            setFormError(error instanceof ApiError ? t(error.message) : t("Could not create the account."));
        },
    });
    const statusMutation = useMutation({
        mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) => updateUserStatus(id, is_active),
        onSuccess: async () => {
            setFormError(null);
            await queryClient.invalidateQueries({ queryKey: ["auth", "users"] });
        },
        onError: (error) => {
            setFormError(error instanceof ApiError ? t(error.message) : t("Could not update the account status."));
        },
    });

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError(null);
        createUserMutation.mutate({
            username,
            first_name: firstName,
            last_name: lastName,
            email,
            password,
            role,
        });
    }

    return (
        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pr-8 lg:pt-16">
            <PageHeader title="User accounts" subtitle="Create accounts and manage access to ECIP." />
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-950">{t("Create an account")}</h2>
                    <p className="mt-1 text-sm leading-6 text-gray-600">{t("Super admins can manage accounts. Admins can upload data, and staff accounts have read-only access.")}</p>
                    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
                        <label className="block space-y-2 text-sm font-medium text-gray-800">
                            {t("Role")}
                            <select className="h-10 w-full rounded-xl border border-gray-300 bg-white px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setRole(event.target.value as "super_admin" | "admin" | "staff")} value={role}>
                                <option value="super_admin">{t("Super Admin")}</option>
                                <option value="admin">{t("Admin")}</option>
                                <option value="staff">{t("Staff")}</option>
                            </select>
                        </label>
                        <label className="block space-y-2 text-sm font-medium text-gray-800">
                            {t("Username")}
                            <input className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setUsername(event.target.value)} required value={username} />
                        </label>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="block space-y-2 text-sm font-medium text-gray-800">
                                {t("First name")}
                                <input className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setFirstName(event.target.value)} required value={firstName} />
                            </label>
                            <label className="block space-y-2 text-sm font-medium text-gray-800">
                                {t("Last name")}
                                <input className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setLastName(event.target.value)} required value={lastName} />
                            </label>
                        </div>
                        <label className="block space-y-2 text-sm font-medium text-gray-800">
                            {t("Email")}
                            <input className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
                        </label>
                        <label className="block space-y-2 text-sm font-medium text-gray-800">
                            {t("Temporary password")}
                            <input autoComplete="new-password" className="h-10 w-full rounded-xl border border-gray-300 px-3 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/20" minLength={8} onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
                        </label>
                        {formError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}
                        {createUserMutation.isSuccess && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{createUserMutation.data.message}</p>}
                        <button className="h-10 w-full rounded-xl bg-emerald-800 px-4 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60" disabled={createUserMutation.isPending} type="submit">
                            {createUserMutation.isPending ? t("Creating…") : `${t("Create")} ${t(ROLE_LABELS[role])}`}
                        </button>
                    </form>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-gray-950">{t("Accounts")}</h2>
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">{usersQuery.data?.length ?? 0}</span>
                    </div>
                    {usersQuery.isPending ? (
                        <p className="mt-6 text-sm text-gray-600">{t("Loading user accounts…")}</p>
                    ) : usersQuery.isError ? (
                        <p role="alert" className="mt-6 text-sm text-red-700">{t("Could not load user accounts.")}</p>
                    ) : usersQuery.data.length === 0 ? (
                        <p className="mt-6 text-sm text-gray-600">{t("No accounts have been added yet.")}</p>
                    ) : (
                        <ul className="mt-5 divide-y divide-gray-100">
                            {usersQuery.data.map((user) => (
                                <li className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between" key={user.id}>
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-gray-900">{[user.first_name, user.last_name].filter(Boolean).join(" ") || user.username}</p>
                                        <p className="mt-1 truncate text-sm text-gray-600">{user.username} · {user.email || t("No email added")}</p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">{t(ROLE_LABELS[user.role])}</span>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.is_active ? "bg-emerald-50 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
                                            {user.is_active ? t("Active") : t("Inactive")}
                                        </span>
                                        <button
                                            className={`rounded-lg px-3 py-2 text-xs font-semibold ${user.is_active ? "bg-red-50 text-red-700 hover:bg-red-100" : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"} disabled:opacity-50`}
                                            disabled={statusMutation.isPending}
                                            onClick={() => statusMutation.mutate({ id: user.id, is_active: !user.is_active })}
                                            type="button"
                                        >
                                            {user.is_active ? t("Deactivate") : t("Activate")}
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {formError && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}
                </section>
            </div>
        </main>
    );
}

export default function AdminUsersPage() {
    return <RoleGate allow="manage_users"><AdminUsersContent /></RoleGate>;
}
