import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Search, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { ROLE_LABELS, type StaffRole } from "@/lib/permissions";
import { listMembers } from "@/lib/services/members";
import { formatListDate, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Members" };
export const dynamic = "force-dynamic";

const PER_PAGE = 25;

function roleName(code: string) {
  return ROLE_LABELS[code as StaffRole] ?? code.replace(/_/g, " ");
}

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("member:read")) {
    return (
      <Notice tone="warning" title="You do not have access to member records">
        <p>Member records are visible to church administrators and super admins.</p>
      </Notice>
    );
  }

  const params = await searchParams;
  const search = (params.q ?? "").trim().slice(0, 60);
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const { members, total } = await listMembers(search, page, PER_PAGE);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const makeHref = (nextPage: number) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (nextPage > 1) query.set("page", String(nextPage));
    const suffix = query.toString();
    return suffix ? `/admin/members?${suffix}` : "/admin/members";
  };

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl tracking-tight text-text">Members</h1>
            <p className="mt-1 text-sm text-text-2">
              {total} registered {total === 1 ? "profile" : "profiles"}
              {search ? ` matching “${search}”` : ""}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {access.permissions.has("member:create") ? (
              <Link
                href="/admin/members/new"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Create account
              </Link>
            ) : null}
            {!access.permissions.has("member:read_contact") ? (
              <Badge tone="neutral">Contact details hidden for your role</Badge>
            ) : null}
          </div>
        </div>

        <form action="/admin/members" method="get" role="search" className="flex gap-2">
          <label htmlFor="member-search" className="sr-only">
            Search members
          </label>
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-2"
            />
            <input
              id="member-search"
              name="q"
              type="search"
              defaultValue={search}
              placeholder={
                access.permissions.has("member:read_contact")
                  ? "Search by name or email"
                  : "Search by name"
              }
              className="min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-2"
            />
          </div>
          <button
            type="submit"
            className="min-h-10 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Search
          </button>
        </form>
      </header>

      {members.length === 0 ? (
        <EmptyState
          icon={<Users aria-hidden="true" className="size-5" />}
          title={search ? "No members match that search" : "No members yet"}
          description={
            search
              ? "Try a shorter name."
              : "Profiles appear here as people register for the app."
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {members.map((member) => (
            <li key={member.id}>
              <Link
                href={`/admin/members/${member.id}`}
                className="flex items-center gap-3 px-3.5 py-3 transition-colors hover:bg-surface-2"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium text-text-2">
                  {initials(member.displayName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium text-text">
                      {member.displayName}
                    </span>
                    {member.roles.length === 0 ? (
                      <Badge tone="neutral">Member</Badge>
                    ) : (
                      member.roles.map((role) => (
                        <Badge
                          key={role}
                          tone={
                            role === "super_admin"
                              ? "gold"
                              : role === "church_admin"
                                ? "royal"
                                : "neutral"
                          }
                        >
                          {roleName(role)}
                        </Badge>
                      ))
                    )}
                  </span>
                  <span className="block truncate text-xs text-text-2">
                    {member.email ?? "Contact hidden"} · {member.departmentCount} department
                    {member.departmentCount === 1 ? "" : "s"} · joined{" "}
                    {formatListDate(member.createdAt)}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-2" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link
              href={makeHref(page - 1)}
              className="inline-flex min-h-9 items-center rounded-[var(--radius-md)] border border-border-strong px-3 text-sm text-text hover:bg-surface-2"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-xs tabular-nums text-text-2">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={makeHref(page + 1)}
              className="inline-flex min-h-9 items-center rounded-[var(--radius-md)] border border-border-strong px-3 text-sm text-text hover:bg-surface-2"
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
