import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import {
  addReadingDayAction,
  deleteReadingDayAction,
  updateReadingDayAction,
  updateReadingPlanAction,
} from "@/app/(admin)/admin/reading-plans/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { getAdminReadingPlan } from "@/lib/services/reading-plans";

export const metadata: Metadata = { title: "Reading Plan" };
export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

const SAVED: Record<string, string> = {
  created: "Plan created. Add days, then publish.",
  updated: "Plan saved.",
  day: "Day saved.",
};

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the values and try again.",
  save: "The change could not be saved.",
  config: "The database connection is not configured.",
  empty: "Add at least one day before publishing.",
  duplicate: "That day number is already used.",
  lastday: "A published plan must keep at least one day.",
};

export default async function AdminReadingPlanPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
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

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const plan = await getAdminReadingPlan(id);
  if (!plan) notFound();

  const canEdit = access.permissions.has("bible_plan:update");
  const canPublish = access.permissions.has("bible_plan:publish");
  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/reading-plans" className="font-medium text-royal hover:underline">
          Reading Plans
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl tracking-tight text-text">{plan.title}</h1>
            <Badge tone={plan.status === "published" ? "success" : "neutral"}>{plan.status}</Badge>
          </div>
          <p className="text-xs text-text-2">
            /reading-plans/{plan.slug} · {plan.days.length}{" "}
            {plan.days.length === 1 ? "day" : "days"}
          </p>
        </div>
        {plan.status === "published" ? (
          <Link
            href={`/reading-plans/${plan.slug}`}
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

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
          Plan details
        </h2>
        <form action={updateReadingPlanAction} className="mt-3 space-y-3">
          <input type="hidden" name="id" value={plan.id} />

          <div>
            <label htmlFor="plan-title" className="block text-xs text-text-2">
              Title
            </label>
            <input
              id="plan-title"
              name="title"
              defaultValue={plan.title}
              disabled={!canEdit}
              required
              minLength={2}
              maxLength={160}
              className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="plan-description" className="block text-xs text-text-2">
              Description
            </label>
            <textarea
              id="plan-description"
              name="description"
              defaultValue={plan.description ?? ""}
              disabled={!canEdit}
              rows={3}
              maxLength={2000}
              className="mt-1 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 py-2 text-sm text-text disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="plan-status" className="block text-xs text-text-2">
              Status
            </label>
            <select
              id="plan-status"
              name="status"
              defaultValue={plan.status === "published" ? "published" : "draft"}
              disabled={!canEdit}
              className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text disabled:opacity-60"
            >
              <option value="draft">Draft</option>
              {canPublish || plan.status === "published" ? (
                <option value="published">Published</option>
              ) : null}
            </select>
            {!canPublish ? (
              <p className="mt-1 text-[0.65rem] text-text-2">
                Your role cannot change publication. Church admins can.
              </p>
            ) : null}
          </div>

          {canEdit ? (
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Save plan
            </button>
          ) : (
            <p className="text-xs text-text-2">Your role can view this plan but not edit it.</p>
          )}
        </form>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text">Days</h2>
          <Badge tone="neutral">{plan.days.length}</Badge>
        </div>

        {plan.days.length === 0 ? (
          <EmptyState
            compact
            icon={<BookOpen aria-hidden="true" className="size-5" />}
            title="No days yet"
            description="Add the first reading below. A plan cannot be published until it has one."
          />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {plan.days.map((day) => (
              <li key={day.id} className="px-3.5 py-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold tabular-nums text-text-2">
                    {day.dayNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text">{day.title ?? `Day ${day.dayNumber}`}</p>
                    <p className="text-xs font-medium text-royal">{day.reference}</p>
                    {day.notes ? (
                      <p className="mt-1 text-xs leading-relaxed text-text-2">{day.notes}</p>
                    ) : null}
                  </div>
                </div>

                {canEdit ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[0.65rem] font-medium text-royal">
                      Edit day {day.dayNumber}
                    </summary>
                    <form action={updateReadingDayAction} className="mt-2 space-y-2">
                      <input type="hidden" name="planId" value={plan.id} />
                      <input type="hidden" name="dayId" value={day.id} />
                      <div>
                        <label
                          htmlFor={`day-title-${day.id}`}
                          className="block text-[0.65rem] text-text-2"
                        >
                          Title (optional)
                        </label>
                        <input
                          id={`day-title-${day.id}`}
                          name="title"
                          defaultValue={day.title ?? ""}
                          maxLength={160}
                          className="mt-0.5 min-h-9 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 text-sm text-text"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`day-reference-${day.id}`}
                          className="block text-[0.65rem] text-text-2"
                        >
                          Passage
                        </label>
                        <input
                          id={`day-reference-${day.id}`}
                          name="reference"
                          defaultValue={day.reference}
                          required
                          minLength={2}
                          maxLength={240}
                          className="mt-0.5 min-h-9 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 text-sm text-text"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`day-notes-${day.id}`}
                          className="block text-[0.65rem] text-text-2"
                        >
                          Notes (optional)
                        </label>
                        <textarea
                          id={`day-notes-${day.id}`}
                          name="notes"
                          defaultValue={day.notes ?? ""}
                          rows={2}
                          maxLength={2000}
                          className="mt-0.5 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 py-1.5 text-sm text-text"
                        />
                      </div>
                      <button
                        type="submit"
                        className="inline-flex min-h-9 items-center rounded-[var(--radius-sm)] bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
                      >
                        Save day
                      </button>
                    </form>

                    <form action={deleteReadingDayAction} className="mt-2">
                      <input type="hidden" name="planId" value={plan.id} />
                      <input type="hidden" name="dayId" value={day.id} />
                      <button
                        type="submit"
                        className="inline-flex min-h-8 items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] px-2.5 text-[0.65rem] text-danger-ink hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"
                      >
                        <Trash2 aria-hidden="true" className="size-3" />
                        Delete day
                      </button>
                    </form>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {canEdit ? (
          <form
            action={addReadingDayAction}
            className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-3.5"
          >
            <input type="hidden" name="planId" value={plan.id} />
            <p className="text-sm font-medium text-text">Add a day</p>
            <div className="grid gap-2 sm:grid-cols-[7rem_1fr]">
              <div>
                <label htmlFor="day-number" className="block text-[0.65rem] text-text-2">
                  Day
                </label>
                <input
                  id="day-number"
                  name="dayNumber"
                  type="number"
                  min={1}
                  max={365}
                  placeholder="Next"
                  className="mt-0.5 min-h-10 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 text-sm text-text"
                />
              </div>
              <div>
                <label htmlFor="day-title" className="block text-[0.65rem] text-text-2">
                  Title (optional)
                </label>
                <input
                  id="day-title"
                  name="title"
                  maxLength={160}
                  placeholder="e.g. The Lord is my shepherd"
                  className="mt-0.5 min-h-10 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 text-sm text-text placeholder:text-text-2"
                />
              </div>
            </div>
            <div>
              <label htmlFor="day-reference" className="block text-[0.65rem] text-text-2">
                Passage
              </label>
              <input
                id="day-reference"
                name="reference"
                required
                minLength={2}
                maxLength={240}
                placeholder="e.g. Psalm 23"
                className="mt-0.5 min-h-10 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 text-sm text-text placeholder:text-text-2"
              />
            </div>
            <div>
              <label htmlFor="day-notes" className="block text-[0.65rem] text-text-2">
                Notes (optional)
              </label>
              <textarea
                id="day-notes"
                name="notes"
                rows={2}
                maxLength={2000}
                placeholder="A short prompt for the reader"
                className="mt-0.5 w-full rounded-[var(--radius-sm)] border border-border-strong bg-bg px-2 py-1.5 text-sm text-text placeholder:text-text-2"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Add day
            </button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
