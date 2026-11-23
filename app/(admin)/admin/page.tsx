import type { Metadata } from "next";
import { CalendarDays, FileText, Megaphone, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

async function countRows(table: string): Promise<number | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { count, error } = await supabase
    .from(table)
    .select("*", { count: "exact", head: true });

  if (error) return null;
  return count ?? 0;
}

export default async function AdminOverviewPage() {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null; // layout already rendered the reason

  const memberCount = await countRows("profiles");

  const stats = [
    { label: "Registered members", value: memberCount, icon: Users, phase: null },
    { label: "Published devotionals", value: null, icon: FileText, phase: 2 },
    { label: "Sermons in library", value: null, icon: Megaphone, phase: 5 },
    { label: "Upcoming events", value: null, icon: CalendarDays, phase: 6 },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-text">Dashboard</h1>
          <p className="mt-1 text-sm text-text-2">
            Real data only. Empty modules say so.
          </p>
        </div>
        <Badge tone="neutral">Church timezone: {CHURCH_TIMEZONE}</Badge>
      </header>

      <section aria-label="Key figures" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-4"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-9 items-center justify-center rounded-full bg-surface-2 text-text-2">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                {stat.phase ? <Badge tone="phase">Phase {stat.phase}</Badge> : null}
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums text-text">
                {stat.value ?? "—"}
              </p>
              <p className="mt-0.5 text-sm text-text-2">{stat.label}</p>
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
            The sidebar hides modules you cannot access; the database enforces the same rule
            independently.
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
            Publishing pipeline
          </h2>
          <EmptyState
            compact
            className="mt-3"
            title="No content modules yet"
            description="The devotional editor arrives in Phase 2. Nothing is scheduled and nothing is queued."
          />
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
          Audit trail
        </h2>
        <EmptyState
          compact
          className="mt-3"
          title="No administrative actions recorded"
          description="Every publish, delete, role change and prayer-request access will be written here, append-only."
        />
      </section>
    </div>
  );
}
