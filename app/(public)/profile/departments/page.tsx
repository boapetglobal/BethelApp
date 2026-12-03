import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UsersRound } from "lucide-react";

import { DepartmentIcon } from "@/components/departments/department-icon";
import { MembershipBadge } from "@/components/departments/membership-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { leaveDepartmentAction } from "@/app/(public)/departments/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { listMyDepartments } from "@/lib/services/departments";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My departments" };
export const dynamic = "force-dynamic";

export default async function MyDepartmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile/departments");

  const [departments, query] = await Promise.all([listMyDepartments(user.id), searchParams]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl tracking-tight text-text">My departments</h1>
        <Link href="/departments" className="text-xs font-medium text-royal hover:underline">
          Browse departments
        </Link>
      </header>

      {query.saved === "left" ? (
        <p className="rounded-[var(--radius-md)] border border-border bg-surface px-3.5 py-2.5 text-xs text-text-2">
          You left the department. You can request to join again whenever you are ready.
        </p>
      ) : null}

      {departments.length === 0 ? (
        <EmptyState
          icon={<UsersRound aria-hidden="true" className="size-5" />}
          title="You have not joined a department yet"
          description="Browse the teams that serve the house and send a request. A church admin will confirm it."
          action={
            <Link
              href="/departments"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Browse departments
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {departments.map((department) => (
            <li key={department.departmentId} className="flex items-center gap-3 px-3.5 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-royal">
                <DepartmentIcon icon={department.icon} className="size-4" />
              </span>

              <div className="min-w-0 flex-1">
                {department.slug ? (
                  <Link
                    href={`/departments/${department.slug}`}
                    className="block truncate text-sm font-medium text-text hover:text-royal-ink"
                  >
                    {department.name ?? "Department"}
                  </Link>
                ) : (
                  <span className="block truncate text-sm font-medium text-text">
                    {department.name ?? "Department"}
                  </span>
                )}
                <p className="text-[0.65rem] text-text-2">
                  {department.status === "pending"
                    ? `Requested ${formatListDate(department.createdAt)}`
                    : department.role === "leader"
                      ? "Department leader"
                      : "Department member"}
                </p>
              </div>

              <MembershipBadge status={department.status} role={department.role} />

              {department.status === "pending" ||
              department.status === "active" ||
              department.status === "suspended" ? (
                <form action={leaveDepartmentAction}>
                  <input type="hidden" name="departmentId" value={department.departmentId} />
                  <input type="hidden" name="slug" value={department.slug ?? ""} />
                  <input type="hidden" name="source" value="profile" />
                  <button
                    type="submit"
                    className="rounded-full border border-border-strong px-2.5 py-1 text-[0.65rem] text-text-2 hover:bg-surface-2 hover:text-text"
                  >
                    {department.status === "pending" ? "Cancel" : "Leave"}
                  </button>
                </form>
              ) : department.slug ? (
                <Link
                  href={`/departments/${department.slug}`}
                  className="rounded-full border border-border-strong px-2.5 py-1 text-[0.65rem] text-text-2 hover:bg-surface-2 hover:text-text"
                >
                  Ask again
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <p className="px-1 text-xs leading-relaxed text-text-2">
        Department chat is visible only to active members of that department.
      </p>
    </div>
  );
}
