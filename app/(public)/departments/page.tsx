import type { Metadata } from "next";
import Link from "next/link";
import { UsersRound } from "lucide-react";

import { DepartmentIcon } from "@/components/departments/department-icon";
import { MembershipBadge } from "@/components/departments/membership-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth/session";
import { listDepartments } from "@/lib/services/departments";

export const metadata: Metadata = { title: "Departments" };
export const dynamic = "force-dynamic";

export default async function DepartmentsPage() {
  const [departments, user] = await Promise.all([listDepartments(), getCurrentUser()]);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl tracking-tight text-text">Departments</h1>
          {user ? (
            <Link
              href="/profile/departments"
              className="text-xs font-medium text-royal hover:underline"
            >
              My departments
            </Link>
          ) : null}
        </div>
        <p className="text-sm text-text-2">
          The teams that serve the house. Request to join here; a church admin confirms.
        </p>
      </header>

      {!user ? (
        <p className="rounded-[var(--radius-md)] border border-border bg-surface px-3.5 py-2.5 text-xs text-text-2">
          <Link href="/login?next=/departments" className="font-medium text-royal hover:underline">
            Sign in
          </Link>{" "}
          to request a place in a department.
        </p>
      ) : null}

      {departments.length === 0 ? (
        <EmptyState
          icon={<UsersRound aria-hidden="true" className="size-5" />}
          title="No departments published yet"
          description="Church administrators create departments in the administration area."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-2.5">
          {departments.map((department) => (
            <li key={department.id}>
              <Link
                href={`/departments/${department.slug}`}
                className="flex h-full flex-col rounded-[var(--radius-lg)] border border-border bg-surface p-3.5 transition-colors hover:border-border-strong hover:bg-surface-2"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-royal">
                    <DepartmentIcon icon={department.icon} className="size-4" />
                  </span>
                  {department.myStatus ? (
                    <MembershipBadge
                      status={department.myStatus}
                      role={department.myRole ?? "member"}
                    />
                  ) : null}
                </div>
                <p className="mt-2 text-sm font-medium text-text">{department.name}</p>
                <p className="mt-0.5 line-clamp-2 text-[0.7rem] leading-snug text-text-2">
                  {department.description ?? "Serving the church."}
                </p>
                <p className="mt-auto pt-2 text-[0.65rem] tabular-nums text-text-2">
                  {department.memberCount} {department.memberCount === 1 ? "member" : "members"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
