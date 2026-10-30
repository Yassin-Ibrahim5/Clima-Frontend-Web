"use client";

import Link from "next/link";
import { useCurrentUser } from "@/hooks/use-current-user";

type RoleGateProps = {
    children: React.ReactNode;
    allow: "signed_in" | "upload" | "manage_users";
};

export function RoleGate({ children, allow }: RoleGateProps) {
    const { data: user, isPending, isError } = useCurrentUser();

    if (isPending) {
        return <main className="mx-auto max-w-3xl px-6 py-16 text-center text-gray-600">Checking your access…</main>;
    }

    if (isError || !user) {
        return (
            <main className="mx-auto max-w-lg px-6 py-20 text-center">
                <h1 className="text-2xl font-semibold text-gray-950">Sign in required</h1>
                <p className="mt-3 text-gray-600">Sign in with your ECIP account to continue.</p>
                <Link href="/login" className="mt-6 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                    Go to sign in
                </Link>
            </main>
        );
    }

    const hasAccess = allow === "signed_in"
        || (allow === "upload" ? user.can_upload : user.can_manage_users);
    if (!hasAccess) {
        return (
            <main className="mx-auto max-w-lg px-6 py-20 text-center">
                <h1 className="text-2xl font-semibold text-gray-950">You don’t have access to this page</h1>
                <p className="mt-3 text-gray-600">Contact an ECIP administrator if you need upload access.</p>
                <Link href="/" className="mt-6 inline-flex rounded-xl bg-emerald-800 px-5 py-3 font-semibold text-white hover:bg-emerald-700">
                    Back to map
                </Link>
            </main>
        );
    }

    return children;
}
