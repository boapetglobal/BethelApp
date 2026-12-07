import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  FileText,
  Megaphone,
  Users,
  type LucideIcon,
} from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminAccess } from "@/lib/auth/session";
import { getAdminOverview } from "@/lib/services/admin-overview";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

type Stat = {
  label: string;
  value: number | null;
  icon: LucideIcon;
  href: string | null;
};

type Queue = {
  label: string;
  value: number | null;
  href: string;
};

const VERBS: Record<string, string> = {
  approve: "Approved",
  decline: "Declined",
  suspend: "Suspended",
  reactivate: "Restored",
  remove: "Removed",
  promote: "Promoted",
  demote: "Demoted",
  create: "Created",
  update: "Updated",
  publish: "Published",
  reject: "Rejected",
  assign: "Assigned",
  status: "Updated",
  notes: "Updated notes on",
};

const ENTITIES: Record<string, string> = {
  department: "department",
  prayer_request: "prayer request",
  testimony: "testimony",
  devotional: "devotional",
  sermon: "sermon",
  event: "event",
};

function actionLabel(action: string) {
  const dot = action.indexOf(".");
  if (dot === -1) return action;
  const entity = action.slice(0, dot);
  const verb = action.slice(dot + 1);
  const label = VERBS[verb] ?? `${verb.charAt(0).toUpperCase()}${verb.slice(1)}`;
  return `${label} ${ENTITIES[entity] ?? entity.replace(/_/g, " ")}`;
}

export default async function AdminOverviewPage() {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null; // layout already rendered the reason

  const overview = await getAdminOverview();

  const statCandidates: Array<Stat | null> = [
    access.permissions.has("member:read")
      ? {
          label: "Registered members",
          value: overview.members,
          icon: Users,
          href: "/admin/members",
        }
      : null,
    access.permissions.has("devotional:read")
      ? {
          label: "Published devotionals",
          value: overview.publishedDevotionals,
          icon: FileText,
          href: "/admin/devotionals",
        }
      : null,
    access.permissions.has("sermon:read")
      ? {
          label: "Sermons in library",
          value: overview.sermons,
          icon: Megaphone,
          href: "/admin/sermons",
        }
      : null,
    access.permissions.has("event:read")
      ? {
          label: "Upcoming events",
          value: overview.upcomingEvents,
          icon: CalendarDays,
          href: "/admin/events",
        }
      : null,
  ];
  const stats = statCandidates.filter((stat): stat is Stat => stat !== null);

  const queueCandidates: Array<Queue | null> = [
    access.permissions.has("department:approve")
      ? {
          label: "Department requests",
          value: overview.departmentRequests,
          href: "/admin/departments",
        }
      : null,
    access.permissions.has("appointment:read")
      ? {
          label: "Appointment requests",
          value: overview.appointmentsPending,
          href: "/admin/appointments",
        }
      : null,
    access.permissions.has("devotional:update")
      ? {
          label: "Devotionals scheduled",
          value: overview.scheduledDevotionals,
          href: "/admin/devotionals",
        }
      : null,
    access.permissions.has("devotional:update")
      ? {
          label: "Devotional drafts",
          value: overview.draftDevotionals,
          href: "/admin/devotionals",
        }
      : null,
    access.permissions.has("bible_plan:update")
      ? {
          label: "Reading plan drafts",
          value: overview.draftReadingPlans,
          href: "/admin/reading-plans",
        }
      : null,
    access.permissions.has("testimony:review")
      ? {
          label: "Testimonies awaiting review",
          value: overview.testimoniesPending,
          href: "/admin/testimonies",
        }
      : null,
    access.permissions.has("prayer_request:read_assigned")
      ? {
          label: "Open prayer requests",
          value: overview.prayerOpen,
          href: "/admin/prayer-requests",
        }
      : null,
    access.permissions.has("event:update")
      ? {
          label: "Event drafts",
          value: overview.draftEvents,
          href: "/admin/events",
        }
      : null,
  ];
  const queues = queueCandidates.filter(
    (queue): queue is Queue => queue !== null && (queue.value ?? 0) > 0,
  );

  const attentionTotal = queues.reduce((total, queue) => total + (queue.value ?? 0), 0);
  const canReadAudit = access.permissions.has("audit:read");

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl tracking-tight text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-text-2">Live figures from the church database.</p>
        </div>
        <Badge tone="neutral">Church timezone: {CHURCH_TIMEZONE}</Badge>
      </header>

      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-full bg-surface-2 text-text-2">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                {stat.href ? <ChevronRight aria-hidden="true" className="size-4 text-text-2" /> : null}
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-text">
                {stat.value ?? "â€”"}
              </p>
              <p className="mt-0.5 text-sm text-text-2">{stat.label}</p>
            </>
          );

          return stat.href ? (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-surface-2"
            >
              {inner}
            </Link>
          ) : (
            <div
              key={stat.label}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-4"
            >
              {inner}
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
            Your access
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm text-text">
            <li>
              <span className="text-text-2">Signed in as </span>
              {access.user.displayName} ({access.user.email})
            </li>
            <li>
              <span className="text-text-2">Roles </span>
              {access.roles.join(", ")}
            </li>
            <li>
              <span className="text-text-2">Permissions held </span>
              {access.permissions.size}
            </li>
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-text-2">
            The sidebar only lists modules you can open; the database enforces the same rules
            independently.
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
              Needs attention
            </h2>
            {attentionTotal > 0 ? <Badge tone="warning">{attentionTotal}</Badge> : null}
          </div>

          {queues.length === 0 ? (
            <EmptyState
              compact
              className="mt-3"
              title="Nothing needs attention"
              description="New requests, drafts and reviews appear here as they arrive."
            />
          ) : (
            <ul className="mt-3 space-y-1.5">
              {queues.map((queue) => (
                <li key={queue.label}>
                  <Link
                    href={queue.href}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-border px-3 py-2 text-sm transition-colors hover:bg-surface-2"
                  >
                    <span className="min-w-0 truncate text-text">{queue.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className="font-semibold tabular-nums text-royal-ink">
                        {queue.value ?? "â€”"}
                      </span>
                      <ChevronRight aria-hidden="true" className="size-3.5 text-text-2" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {canReadAudit ? (
        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
            Recent activity
          </h2>

          {overview.activity.length === 0 ? (
            <EmptyState
              compact
              className="mt-3"
              title="No administrative actions recorded yet"
              description="Approvals, publishes and edits appear here as they happen."
            />
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {overview.activity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-baseline justify-between gap-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate text-text">{actionLabel(item.action)}</span>
                  <span className="shrink-0 text-[0.65rem] tabular-nums text-text-2">
                    {formatInTimeZone(
                      new Date(item.createdAt),
                      CHURCH_TIMEZONE,
                      "d MMM Â· HH:mm",
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}

