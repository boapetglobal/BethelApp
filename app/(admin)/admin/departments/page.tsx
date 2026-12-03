import type { Metadata } from "next";
import Link from "next/link";
import { UsersRound } from "lucide-react";

import { DepartmentIcon } from "@/components/departments/department-icon";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { createDepartmentAction } from "@/app/(admin)/admin/departments/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminDepartments } from "@/lib/services/departments";

export const metadata: Metadata = { title: "Departments" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the details and try again.",
  save: "The change could not be saved.",
  config: "The database connection is not configured.",
};

export default async function AdminDepartmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  const canManage = access.permissions.has("department:manage");
  const canApprove = access.permissions.has("department:approve");
  if (!canManage && !canApprove) {
    return (
      <Notice tone="warning" title="You do not have access to departments">
        <p>Department membership is managed by church administrators.</p>
      </Notice>
    );
  }

  const [departments, params] = await Promise.all([listAdminDepartments(), searchParams]);
  const pendingTotal = departments.reduce((total, department) => total + department.pendingCount, 0);
  const error = params.error ? ERRORS[params.error] : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl tracking-tight text-text">Departments</h1>
          <p className="mt-1 text-sm text-text-2">
            Approve members, suspend access and moderate department chat.
          </p>
        </div>
        <Badge tone={pendingTotal > 0 ? "warning" : "neutral"}>
          {pendingTotal} pending {pendingTotal === 1 ? "request" : "requests"}
        </Badge>
      </header>

      {error ? (
        <Notice tone="danger" title="That did not go through">
          <p>{error}</p>
        </Notice>
      ) : null}

      {departments.length === 0 ? (
        <EmptyState
          icon={<UsersRound aria-hidden="true" className="size-5" />}
          title="No departments yet"
          description="Create the first department below."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {departments.map((department) => (
            <li key={department.id} className="flex items-center gap-3 px-3.5 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-royal">
                <DepartmentIcon icon={department.icon} className="size-4" />
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/admin/departments/${department.slug}`}
                    className="truncate text-sm font-medium text-text hover:text-royal-ink"
                  >
                    {department.name}
                  </Link>
                  {!department.isActive ? <Badge tone="neutral">Hidden</Badge> : null}
                </div>
                <p className="text-xs text-text-2">
                  {department.activeCount} active · {department.pendingCount} pending
                </p>
              </div>

              {department.pendingCount > 0 ? (
                <Badge tone="warning">{department.pendingCount} new</Badge>
              ) : null}

              <Link
                href={`/admin/departments/${department.slug}`}
                className="shrink-0 rounded-full border border-border-strong px-2.5 py-1 text-[0.65rem] text-text-2 hover:bg-surface-2 hover:text-text"
              >
                Manage
              </Link>
            </li>
          ))}
        </ul>
      )}

      {canManage ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
          <summary className="cursor-pointer text-sm font-medium text-text">
            Add a department
          </summary>
          <form action={createDepartmentAction} className="mt-3 space-y-2">
            <div>
              <label htmlFor="new-department-name" className="block text-xs text-text-2">
                Name
              </label>
              <input
                id="new-department-name"
                name="name"
                required
                minLength={2}
                maxLength={80}
                className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text"
              />
            </div>
            <div>
              <label htmlFor="new-department-description" className="block text-xs text-text-2">
                Description (optional)
              </label>
              <textarea
                id="new-department-description"
                name="description"
                rows={2}
                maxLength={500}
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Create department
            </button>
          </form>
        </details>
      ) : null}

      <p className="text-xs text-text-2">
        Every approval, suspension, removal and chat deletion is written to the audit log.
      </p>
    </div>
  );
}
