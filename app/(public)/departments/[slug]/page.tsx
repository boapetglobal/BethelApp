import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DepartmentChat } from "@/components/departments/department-chat";
import { DepartmentIcon } from "@/components/departments/department-icon";
import { MembershipBadge } from "@/components/departments/membership-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { joinDepartmentAction, leaveDepartmentAction } from "@/app/(public)/departments/actions";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getDepartment,
  listDepartmentMembers,
  listDepartmentMessages,
} from "@/lib/services/departments";
import { initials } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const department = await getDepartment(slug);
  return { title: department ? department.name : "Department" };
}

const FLASH: Record<string, { tone: "success" | "info" | "warning" | "danger"; title: string; body: string }> = {
  requested: {
    tone: "success",
    title: "Request sent",
    body: "A church admin will review it. You can follow the status from your profile.",
  },
  left: {
    tone: "info",
    title: "You left the department",
    body: "You can request to join again at any time.",
  },
  request: {
    tone: "warning",
    title: "That request could not be sent",
    body: "You may already be a member or have a request waiting. Check your profile.",
  },
  leave: {
    tone: "warning",
    title: "That did not go through",
    body: "Please try again, or speak with a church admin.",
  },
  config: {
    tone: "danger",
    title: "Departments are unavailable",
    body: "The database connection is not configured.",
  },
};

export default async function DepartmentPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [department, user] = await Promise.all([getDepartment(slug), getCurrentUser()]);
  if (!department) notFound();

  const isActive = department.myStatus === "active";
  const [members, messages] = await Promise.all([
    listDepartmentMembers(department.id),
    isActive ? listDepartmentMessages(department.id) : Promise.resolve([]),
  ]);

  const flash = FLASH[query.saved ?? ""] ?? FLASH[query.error ?? ""];

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/departments" className="font-medium text-royal hover:underline">
          Departments
        </Link>
      </nav>

      <header className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-royal/10 text-royal">
          <DepartmentIcon icon={department.icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl tracking-tight text-text">{department.name}</h1>
            {department.myStatus ? (
              <MembershipBadge status={department.myStatus} role={department.myRole ?? "member"} />
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-text-2">
            {department.memberCount} {department.memberCount === 1 ? "member" : "members"}
            {department.leaderNames ? ` · Led by ${department.leaderNames}` : ""}
          </p>
        </div>
      </header>

      {department.description ? (
        <p className="text-sm leading-relaxed text-text-2">{department.description}</p>
      ) : null}

      {flash ? (
        <Notice tone={flash.tone} title={flash.title}>
          <p>{flash.body}</p>
        </Notice>
      ) : null}

      {!user ? (
        <Notice
          tone="info"
          title="Sign in to join this department"
          action={
            <Link
              href={`/login?next=${encodeURIComponent(`/departments/${department.slug}`)}`}
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Sign in
            </Link>
          }
        >
          <p>Requests need an account so the department can reach you.</p>
        </Notice>
      ) : department.myStatus === null || department.myStatus === "declined" ? (
        <form
          action={joinDepartmentAction}
          className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-3.5"
        >
          <input type="hidden" name="departmentId" value={department.id} />
          <input type="hidden" name="slug" value={department.slug} />
          <label htmlFor="join-note" className="block text-sm font-medium text-text">
            {department.myStatus === "declined"
              ? "Request to join again"
              : "Request to join this department"}
          </label>
          <input
            id="join-note"
            name="note"
            maxLength={500}
            placeholder="Optional: a short note for the leader"
            className="min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text placeholder:text-text-2"
          />
          <button
            type="submit"
            className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Send request
          </button>
        </form>
      ) : department.myStatus === "pending" ? (
        <Notice
          tone="warning"
          title="Your request is waiting for approval"
          action={
            <form action={leaveDepartmentAction}>
              <input type="hidden" name="departmentId" value={department.id} />
              <input type="hidden" name="slug" value={department.slug} />
              <button
                type="submit"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
              >
                Cancel request
              </button>
            </form>
          }
        >
          <p>A church admin reviews new requests. You will keep full access to the rest of the app meanwhile.</p>
        </Notice>
      ) : department.myStatus === "suspended" ? (
        <Notice tone="danger" title="Your membership is suspended">
          <p>Contact a church admin or the department leader to have it restored.</p>
        </Notice>
      ) : null}

      {isActive && user ? (
        <DepartmentChat
          departmentId={department.id}
          initialMessages={messages}
          currentUserId={user.id}
          canPost
          canModerate={department.myRole === "leader"}
        />
      ) : null}

      {members.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Members</h2>
            <span className="text-xs tabular-nums text-text-2">{members.length}</span>
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {members.map((member) => (
              <li key={member.userId} className="flex items-center gap-2.5 px-3.5 py-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium text-text-2">
                  {initials(member.displayName)}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-text">{member.displayName}</span>
                {member.role === "leader" ? <Badge tone="gold">Leader</Badge> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : !isActive ? (
        <EmptyState
          compact
          title="Member names are visible to the team"
          description="Once you are approved, you will see the roster and the department chat here."
        />
      ) : null}

      {isActive ? (
        <form action={leaveDepartmentAction} className="pt-1">
          <input type="hidden" name="departmentId" value={department.id} />
          <input type="hidden" name="slug" value={department.slug} />
          <button type="submit" className="text-xs text-text-2 underline underline-offset-2 hover:text-text">
            Leave this department
          </button>
        </form>
      ) : null}
    </div>
  );
}
