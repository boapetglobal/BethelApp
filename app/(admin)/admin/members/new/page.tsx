import type { Metadata } from "next";
import Link from "next/link";

import { CreateUserForm } from "@/components/admin/create-user-form";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";

export const metadata: Metadata = { title: "New account" };
export const dynamic = "force-dynamic";

export default async function NewMemberPage() {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("member:create")) {
    return (
      <Notice tone="warning" title="You cannot create accounts">
        <p>Account creation is limited to church administrators and super admins.</p>
        <Link href="/admin/members" className="underline underline-offset-4">
          Back to members
        </Link>
      </Notice>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">New account</h1>
        <p className="mt-1 text-sm text-text-2">
          Create an active sign-in for a member or staff worker. They can change their password after signing in.
        </p>
      </header>

      <CreateUserForm canAssignRoles={access.permissions.has("role:grant")} />
    </div>
  );
}
