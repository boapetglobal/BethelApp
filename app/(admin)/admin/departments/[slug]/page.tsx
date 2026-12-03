import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DepartmentChat } from "@/components/departments/department-chat";
import { DepartmentIcon } from "@/components/departments/department-icon";
import { MembershipBadge } from "@/components/departments/membership-badge";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  reviewMembershipAction,
  updateDepartmentAction,
} from "@/app/(admin)/admin/departments/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { getAdminDepartment, type DepartmentMember } from "@/lib/services/departments";
import { cn, formatListDate, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Department" };
export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

const SAVED: Record<string, string> = {
  approve: "Member approved.",
  decline: "Request declined.",
  suspend: "Member suspended.",
  reactivate: "Member restored.",
  remove: "Member removed.",
  promote: "Leader assigned.",
  demote: "Leader role removed.",
  department: "Department details updated.",
  created: "Department created.",
};

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the details and try again.",
  save: "The change could not be saved.",
  config: "The database connection is not configured.",
};

function ActionButton({
  departmentId,
  slug,
  memberId,
  intent,
  label,
  variant = "outline",
}: {
  departmentId: string;
  slug: string;
  memberId: string;
  intent: string;
  label: string;
  variant?: "primary" | "outline" | "danger";
}) {
  return (
    <form action={reviewMembershipAction}>
      <input type="hidden" name="departmentId" value={departmentId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="intent" value={intent} />
      <button
        type="submit"
        className={cn(
          "min-h-8 rounded-full border px-2.5 text-[0.65rem] font-medium",
          variant === "primary"
            ? "border-royal bg-royal text-white hover:bg-royal-ink"
            : variant === "danger"
              ? "border-[color-mix(in_srgb,var(--danger)_40%,transparent)] text-danger-ink hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"
              : "border-border-strong text-text-2 hover:bg-surface-2 hover:text-text",
        )}
      >
        {label}
      </button>
    </form>
  );
}

function MemberRow({
  departmentId,
  slug,
  member,
  actions,
}: {
  departmentId: string;
  slug: string;
  member: DepartmentMember;
  actions: React.ReactNode;
}) {
  return (
    <li className="px-3.5 py-3">
      <div className="flex items-start gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-medium text-text-2">
          {initials(member.displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-medium text-text">{member.displayName}</p>
            {member.role === "leader" ? <Badge tone="gold">Leader</Badge> : null}
            {member.status !== "active" ? (
              <MembershipBadge status={member.status} role={member.role} />
            ) : null}
          </div>
          <p className="text-[0.65rem] text-text-2">
            {member.status === "pending"
              ? `Requested ${member.requestedAt ? formatListDate(member.requestedAt) : "—"}`
              : member.joinedAt
                ? `Joined ${formatListDate(member.joinedAt)}`
                : "Not yet joined"}
          </p>
          {member.note ? (
            <p className="mt-1 rounded-[var(--radius-sm)] bg-surface-2 px-2 py-1 text-xs leading-relaxed text-text-2">
              “{member.note}”
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">{actions}</div>
    </li>
  );
}

export default async function AdminDepartmentPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  const canManage = access.permissions.has("department:manage");
  const canApprove = access.permissions.has("department:approve");
  if (!canManage && !canApprove) {
    return (
      <Notice tone="warning" title="You do not have access to this department">
        <p>Department membership is managed by church administrators.</p>
      </Notice>
    );
  }

  const department = await getAdminDepartment(slug);
  if (!department) notFound();

  const canModerate =
    canManage || access.permissions.has("department:moderate");

  const pending = department.members.filter((member) => member.status === "pending");
  const active = department.members.filter((member) => member.status === "active");
  const inactive = department.members.filter(
    (member) => member.status === "suspended" || member.status === "declined",
  );

  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/departments" className="font-medium text-royal hover:underline">
          Departments
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-royal/10 text-royal">
            <DepartmentIcon icon={department.icon} className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl tracking-tight text-text">{department.name}</h1>
              {department.isActive ? (
                <Badge tone="success">Live</Badge>
              ) : (
                <Badge tone="neutral">Hidden</Badge>
              )}
            </div>
            <p className="text-xs text-text-2">
              {active.length} active · {pending.length} pending · {department.messages.length} chat{" "}
              {department.messages.length === 1 ? "message" : "messages"}
            </p>
          </div>
        </div>

        {department.isActive ? (
          <Link
            href={`/departments/${department.slug}`}
            className="text-xs font-medium text-royal hover:underline"
          >
            View public page
          </Link>
        ) : null}
      </header>

      {saved ? (
        <Notice tone="success" title={saved}>
          <p>The change is live.</p>
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="danger" title="That did not go through">
          <p>{error}</p>
        </Notice>
      ) : null}

      {canManage ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
          <summary className="cursor-pointer text-sm font-medium text-text">
            Edit department details
          </summary>
          <form action={updateDepartmentAction} className="mt-3 space-y-3">
            <input type="hidden" name="id" value={department.id} />
            <input type="hidden" name="slug" value={department.slug} />
            <div>
              <label htmlFor="department-name" className="block text-xs text-text-2">
                Name
              </label>
              <input
                id="department-name"
                name="name"
                defaultValue={department.name}
                required
                minLength={2}
                maxLength={80}
                className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text"
              />
            </div>
            <div>
              <label htmlFor="department-description" className="block text-xs text-text-2">
                Description
              </label>
              <textarea
                id="department-description"
                name="description"
                defaultValue={department.description ?? ""}
                rows={2}
                maxLength={500}
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label htmlFor="department-order" className="block text-xs text-text-2">
                  Sort order
                </label>
                <input
                  id="department-order"
                  name="sortOrder"
                  type="number"
                  min={0}
                  max={999}
                  defaultValue={department.sortOrder}
                  className="mt-1 min-h-10 w-24 rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text"
                />
              </div>
              <label className="flex items-center gap-2 pt-4 text-sm text-text">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={department.isActive}
                  className="size-4"
                />
                Visible to members
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Save department
            </button>
          </form>
        </details>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text">Pending requests</h2>
          <Badge tone={pending.length > 0 ? "warning" : "neutral"}>{pending.length}</Badge>
        </div>
        {pending.length === 0 ? (
          <EmptyState
            compact
            title="No requests waiting"
            description="New join requests appear here for approval."
          />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {pending.map((member) => (
              <MemberRow
                key={member.userId}
                departmentId={department.id}
                slug={department.slug}
                member={member}
                actions={
                  <>
                    <ActionButton
                      departmentId={department.id}
                      slug={department.slug}
                      memberId={member.userId}
                      intent="approve"
                      label="Approve"
                      variant="primary"
                    />
                    <ActionButton
                      departmentId={department.id}
                      slug={department.slug}
                      memberId={member.userId}
                      intent="decline"
                      label="Decline"
                      variant="danger"
                    />
                  </>
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text">Active members</h2>
          <Badge tone="success">{active.length}</Badge>
        </div>
        {active.length === 0 ? (
          <EmptyState compact title="No active members yet" description="Approved members appear here." />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {active.map((member) => (
              <MemberRow
                key={member.userId}
                departmentId={department.id}
                slug={department.slug}
                member={member}
                actions={
                  <>
                    {member.role === "leader" ? (
                      <ActionButton
                        departmentId={department.id}
                        slug={department.slug}
                        memberId={member.userId}
                        intent="demote"
                        label="Remove leader"
                      />
                    ) : (
                      <ActionButton
                        departmentId={department.id}
                        slug={department.slug}
                        memberId={member.userId}
                        intent="promote"
                        label="Make leader"
                      />
                    )}
                    <ActionButton
                      departmentId={department.id}
                      slug={department.slug}
                      memberId={member.userId}
                      intent="suspend"
                      label="Suspend"
                      variant="danger"
                    />
                    <ActionButton
                      departmentId={department.id}
                      slug={department.slug}
                      memberId={member.userId}
                      intent="remove"
                      label="Remove"
                      variant="danger"
                    />
                  </>
                }
              />
            ))}
          </ul>
        )}
      </section>

      {inactive.length > 0 ? (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text">Suspended and declined</h2>
            <Badge tone="neutral">{inactive.length}</Badge>
          </div>
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {inactive.map((member) => (
              <MemberRow
                key={member.userId}
                departmentId={department.id}
                slug={department.slug}
                member={member}
                actions={
                  <>
                    {member.status === "suspended" ? (
                      <ActionButton
                        departmentId={department.id}
                        slug={department.slug}
                        memberId={member.userId}
                        intent="reactivate"
                        label="Restore"
                        variant="primary"
                      />
                    ) : (
                      <ActionButton
                        departmentId={department.id}
                        slug={department.slug}
                        memberId={member.userId}
                        intent="approve"
                        label="Approve"
                        variant="primary"
                      />
                    )}
                    <ActionButton
                      departmentId={department.id}
                      slug={department.slug}
                      memberId={member.userId}
                      intent="remove"
                      label="Remove"
                      variant="danger"
                    />
                  </>
                }
              />
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-text">Chat moderation</h2>
        <DepartmentChat
          departmentId={department.id}
          initialMessages={department.messages}
          currentUserId={access.user.id}
          canPost={false}
          canModerate={canModerate}
          readOnlyNote="Administrators can read and remove messages, but post through their own membership."
        />
      </section>

      <p className="text-xs text-text-2">
        Every approval, suspension, removal and chat deletion is written to the audit log.
      </p>
    </div>
  );
}
