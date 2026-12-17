import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";

import { OfficePhoneCodeForm } from "@/components/admin/office-phone-code-form";
import { MembershipBadge } from "@/components/departments/membership-badge";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { grantRoleAction, revokeRoleAction } from "@/app/(admin)/admin/members/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { getMemberPhoneStatus } from "@/lib/services/office-verification";
import { ROLE_LABELS, type StaffRole } from "@/lib/permissions";
import { getMember, listRoleOptions } from "@/lib/services/members";
import { formatListDate, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Member" };
export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

const SAVED: Record<string, string> = {
  granted: "Role granted. The member now has staff access.",
  revoked: "Role removed.",
};

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the selection and try again.",
  save: "The change could not be saved. The last super admin cannot be removed.",
  config: "The database connection is not configured.",
};

function roleName(code: string) {
  return ROLE_LABELS[code as StaffRole] ?? code.replace(/_/g, " ");
}

function roleTone(code: string) {
  return code === "super_admin" ? "gold" : code === "church_admin" ? "royal" : "neutral";
}

export default async function AdminMemberPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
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

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const member = await getMember(id);
  if (!member) notFound();

  const phoneStatus = await getMemberPhoneStatus(member.id);
  const canIssueOfficeCode = access.permissions.has("member:update");
  const roleOptions = access.permissions.has("role:grant") ? await listRoleOptions() : [];
  const canGrant = access.permissions.has("role:grant");
  const canRevoke = access.permissions.has("role:revoke");
  const grantable = roleOptions.filter((option) => !member.roles.includes(option.code));
  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/members" className="font-medium text-royal hover:underline">
          Members
        </Link>
      </nav>

      <header className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-base font-semibold text-text-2">
          {initials(member.displayName)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl tracking-tight text-text">{member.displayName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {member.roles.length === 0 ? (
              <Badge tone="neutral">Member</Badge>
            ) : (
              member.roles.map((role) => (
                <Badge key={role} tone={roleTone(role)}>
                  {roleName(role)}
                </Badge>
              ))
            )}
            {member.isMember ? <Badge tone="success">Church member</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-text-2">
            Joined {formatListDate(member.createdAt)}
            {member.lastSeenAt ? ` · Last seen ${formatListDate(member.lastSeenAt)}` : ""}
          </p>
        </div>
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

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
              Contact
            </h2>
            {member.email || member.phone ? (
              <dl className="mt-3 space-y-2 text-sm">
                {member.email ? (
                  <div className="flex flex-wrap gap-x-3">
                    <dt className="text-text-2">Email</dt>
                    <dd className="min-w-0 break-all text-text">{member.email}</dd>
                  </div>
                ) : null}
                {member.phone ? (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <dt className="text-text-2">Phone</dt>
                    <dd className="flex flex-wrap items-center gap-2 text-text">
                      <span>{member.phone}</span>
                      {phoneStatus.phoneVerified ? (
                        <Badge tone="success">Verified</Badge>
                      ) : (
                        <Badge tone="warning">Not verified</Badge>
                      )}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="mt-3 flex items-center gap-2 text-sm text-text-2">
                <Lock aria-hidden="true" className="size-4" />
                Contact details are hidden for your role.
              </p>
            )}
          </section>

          {canIssueOfficeCode ? (
            <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
                Phone verification
              </h2>
              {!member.phone ? (
                <p className="mt-3 text-sm text-text-2">
                  No phone number on file. The member can add one in Account settings.
                </p>
              ) : phoneStatus.phoneVerified ? (
                <p className="mt-3 text-sm text-text-2">
                  This member&apos;s phone number is verified
                  {phoneStatus.phoneVerifiedAt
                    ? ` (${formatListDate(phoneStatus.phoneVerifiedAt)})`
                    : ""}
                  .
                </p>
              ) : (
                <>
                  <p className="mt-2 text-sm text-text-2">
                    If voice calls cannot reach the member, confirm their identity in person at the
                    church office and generate a single-use code for them to enter under{" "}
                    <span className="font-medium text-text">Profile → Verify phone</span>.
                  </p>
                  <OfficePhoneCodeForm userId={member.id} />
                </>
              )}
            </section>
          ) : null}

          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
                Departments
              </h2>
              <span className="text-xs tabular-nums text-text-2">{member.departments.length}</span>
            </div>
            {member.departments.length === 0 ? (
              <p className="mt-3 text-sm text-text-2">Not a member of any department yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {member.departments.map((department) => (
                  <li
                    key={`${department.slug}-${department.role}`}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    {department.slug ? (
                      <Link
                        href={`/admin/departments/${department.slug}`}
                        className="min-w-0 truncate text-sm text-text hover:text-royal-ink"
                      >
                        {department.name}
                      </Link>
                    ) : (
                      <span className="min-w-0 truncate text-sm text-text">{department.name}</span>
                    )}
                    <MembershipBadge status={department.status} role={department.role} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
              Account
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">Onboarded</dt>
                <dd className="text-text">
                  {member.onboardedAt ? formatListDate(member.onboardedAt) : "Not yet"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">Registered</dt>
                <dd className="text-text">{formatListDate(member.createdAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-2">Departments</dt>
                <dd className="tabular-nums text-text">{member.departmentCount}</dd>
              </div>
            </dl>
          </section>

          {canGrant || canRevoke ? (
            <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
                Staff roles
              </h2>

              {member.roles.length === 0 ? (
                <p className="mt-3 text-sm text-text-2">
                  No staff role. This profile has member access only.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {member.roles.map((role) => (
                    <li key={role} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-text">{roleName(role)}</p>
                        <p className="truncate text-[0.65rem] text-text-2">{role}</p>
                      </div>
                      {canRevoke ? (
                        <form action={revokeRoleAction}>
                          <input type="hidden" name="userId" value={member.id} />
                          <input type="hidden" name="role" value={role} />
                          <button
                            type="submit"
                            className="rounded-full border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] px-2.5 py-1 text-[0.65rem] text-danger-ink hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"
                          >
                            Revoke
                          </button>
                        </form>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}

              {canGrant && grantable.length > 0 ? (
                <form action={grantRoleAction} className="mt-4 space-y-2 border-t border-border pt-3">
                  <input type="hidden" name="userId" value={member.id} />
                  <label htmlFor="grant-role" className="block text-xs text-text-2">
                    Grant a role
                  </label>
                  <select
                    id="grant-role"
                    name="role"
                    required
                    defaultValue=""
                    className="min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text"
                  >
                    <option value="" disabled>
                      Choose a role
                    </option>
                    {grantable.map((option) => (
                      <option key={option.code} value={option.code}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
                  >
                    Grant role
                  </button>
                  <p className="text-[0.65rem] leading-relaxed text-text-2">
                    Granting a staff role also activates administration access. Every change is
                    written to the audit log.
                  </p>
                </form>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
