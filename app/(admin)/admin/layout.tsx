import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AdminFlash } from "@/components/admin/admin-flash";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { BrandLockup } from "@/components/bethel/logo";
import { ThemeToggleServer } from "@/components/bethel/theme-toggle-server";
import { signOut } from "@/app/(auth)/actions";
import { getAdminAccess, roleLabel } from "@/lib/auth/session";

export const metadata = { title: "Administration" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await getAdminAccess();

  if (access.status === "unauthenticated") {
    redirect("/login?next=/admin");
  }

  if (access.status !== "ok") {
    return <AccessScreen status={access.status} message={"message" in access ? access.message : undefined} />;
  }

  return (
    <div className="min-h-dvh lg:flex">
      <AdminSidebar permissions={Array.from(access.permissions)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-text">{access.user.displayName}</p>
            <p className="truncate text-xs text-text-2">
              {access.roles.map((role) => roleLabel(role)).join(" · ")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleServer />
            <form action={signOut}>
              <button
                type="submit"
                className="min-h-9 rounded-[var(--radius-sm)] border border-border-strong px-3 text-sm text-text hover:bg-surface-2"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main id="main" className="flex-1 px-4 py-6 sm:px-6">
          <Suspense fallback={null}>
            <AdminFlash />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}

function AccessScreen({ status, message }: { status: string; message?: string }) {
  const schemaMissing =
    status === "error" &&
    (message?.includes("Could not find the table") ?? false) === true;

  const copy: Record<string, { title: string; body: string }> = {
    unconfigured: {
      title: "Administration is not configured",
      body: "Add your Supabase project URL and anon key to .env.local, then apply the migrations in supabase/migrations. Admin access requires an admin_users row and a staff role.",
    },
    forbidden: {
      title: "This account has no administrative access",
      body: "You are signed in, but this account does not hold an active administration role. Ask a Super Admin to grant one if that is expected.",
    },
    error: schemaMissing
      ? {
          title: "The administration schema has not been applied yet",
          body: "The database answers, but its tables do not exist. Apply supabase/migrations with `supabase db push`, then bootstrap the first Super Admin, then reload.",
        }
      : {
          title: "Administration data is unavailable",
          body: message ?? "The database could not be queried. Check that migrations have been applied.",
        },
  };

  const entry = copy[status] ?? copy.error;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 px-5 py-10">
      <BrandLockup size="sm" />

      <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-6">
        <h1 className="font-display text-2xl tracking-tight text-text">
          {entry?.title ?? "Administration unavailable"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-2">{entry?.body}</p>
        <p className="mt-4 text-xs text-text-2">
          Nothing is shown here rather than showing invented numbers.
        </p>
      </div>
    </div>
  );
}
