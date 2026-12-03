import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { createReadingPlanAction } from "@/app/(admin)/admin/reading-plans/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminReadingPlans } from "@/lib/services/reading-plans";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Reading Plans" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the values and try again.",
  save: "The change could not be saved.",
  config: "The database connection is not configured.",
  empty: "Add at least one day before publishing.",
};

export default async function AdminReadingPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (
    !access.permissions.has("bible_plan:read") &&
    !access.permissions.has("bible_plan:create") &&
    !access.permissions.has("bible_plan:update")
  ) {
    return (
      <Notice tone="warning" title="You do not have access to reading plans">
        <p>Reading plans are managed by church administrators and discipleship staff.</p>
      </Notice>
    );
  }

  const [plans, params] = await Promise.all([listAdminReadingPlans(), searchParams]);
  const canCreate = access.permissions.has("bible_plan:create");
  const error = params.error ? ERRORS[params.error] : null;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Reading Plans</h1>
        <p className="mt-1 text-sm text-text-2">
          Guided scripture journeys. Publish a plan once it has at least one day.
        </p>
      </header>

      {error ? (
        <Notice tone="danger" title="That did not go through">
          <p>{error}</p>
        </Notice>
      ) : null}

      {plans.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" className="size-5" />}
          title="No reading plans yet"
          description="Create the first plan below, then add its days."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {plans.map((plan) => (
            <li key={plan.id} className="flex items-center gap-3 px-3.5 py-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-royal">
                <BookOpen aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/admin/reading-plans/${plan.id}`}
                    className="truncate text-sm font-medium text-text hover:text-royal-ink"
                  >
                    {plan.title}
                  </Link>
                  <Badge tone={plan.status === "published" ? "success" : "neutral"}>
                    {plan.status}
                  </Badge>
                </div>
                <p className="text-xs text-text-2">
                  {plan.dayCount} {plan.dayCount === 1 ? "day" : "days"}
                  {plan.publishedAt ? ` · published ${formatListDate(plan.publishedAt)}` : ""}
                </p>
              </div>
              <Link
                href={`/admin/reading-plans/${plan.id}`}
                className="shrink-0 rounded-full border border-border-strong px-2.5 py-1 text-[0.65rem] text-text-2 hover:bg-surface-2 hover:text-text"
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
          <summary className="cursor-pointer text-sm font-medium text-text">Add a reading plan</summary>
          <form action={createReadingPlanAction} className="mt-3 space-y-2">
            <div>
              <label htmlFor="plan-title" className="block text-xs text-text-2">
                Title
              </label>
              <input
                id="plan-title"
                name="title"
                required
                minLength={2}
                maxLength={160}
                className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text"
              />
            </div>
            <div>
              <label htmlFor="plan-description" className="block text-xs text-text-2">
                Description (optional)
              </label>
              <textarea
                id="plan-description"
                name="description"
                rows={2}
                maxLength={2000}
                className="mt-1 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Create plan
            </button>
          </form>
        </details>
      ) : null}
    </div>
  );
}
