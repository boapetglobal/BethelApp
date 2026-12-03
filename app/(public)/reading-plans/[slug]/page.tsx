import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Check } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { toggleReadingDayAction } from "@/app/(public)/reading-plans/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { getReadingPlan } from "@/lib/services/reading-plans";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type Query = Promise<{ error?: string }>;

const ERRORS: Record<string, string> = {
  invalid: "That reading could not be found.",
  save: "Your progress could not be saved.",
  config: "Reading plans are unavailable right now.",
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const plan = await getReadingPlan(slug, null);
  return { title: plan ? plan.title : "Reading Plan" };
}

export default async function ReadingPlanPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
}) {
  const [{ slug }, query, user] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const plan = await getReadingPlan(slug, user?.id ?? null);
  if (!plan) notFound();

  const completed = new Set(plan.completed);
  const percent =
    plan.dayCount > 0 ? Math.min(100, Math.round((completed.size / plan.dayCount) * 100)) : 0;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/reading-plans" className="font-medium text-royal hover:underline">
          Reading Plans
        </Link>
      </nav>

      <header className="space-y-1">
        <h1 className="font-display text-2xl leading-tight tracking-tight text-text">
          {plan.title}
        </h1>
        {plan.description ? (
          <p className="text-sm leading-relaxed text-text-2">{plan.description}</p>
        ) : null}
      </header>

      {error ? (
        <Notice tone="danger" title="That did not work">
          <p>{error}</p>
        </Notice>
      ) : null}

      {!user ? (
        <Notice
          tone="info"
          title="Sign in to track your progress"
          action={
            <Link
              href={`/login?next=${encodeURIComponent(`/reading-plans/${plan.slug}`)}`}
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Sign in
            </Link>
          }
        >
          <p>You can read every day now. Signing in saves which days you have finished.</p>
        </Notice>
      ) : null}

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-text">
            {completed.size} of {plan.dayCount} {plan.dayCount === 1 ? "day" : "days"} complete
          </span>
          <span className="tabular-nums text-text-2">{percent}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-royal" style={{ width: `${percent}%` }} />
        </div>
      </section>

      {plan.days.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" className="size-5" />}
          title="This plan has no readings yet"
          description="The church is still preparing it. Check back soon."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {plan.days.map((day) => {
            const done = completed.has(day.dayNumber);
            return (
              <li key={day.id} className="flex items-start gap-3 px-3.5 py-3">
                <span
                  className={
                    done
                      ? "flex size-8 shrink-0 items-center justify-center rounded-full bg-royal text-xs font-semibold text-white"
                      : "flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold tabular-nums text-text-2"
                  }
                >
                  {done ? <Check aria-hidden="true" className="size-4" /> : day.dayNumber}
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className={
                      done
                        ? "text-sm font-medium text-text-2 line-through"
                        : "text-sm font-medium text-text"
                    }
                  >
                    {day.title ?? `Day ${day.dayNumber}`}
                  </p>
                  <p className="text-xs font-medium text-royal">{day.reference}</p>
                  {day.notes ? (
                    <p className="mt-1 text-xs leading-relaxed text-text-2">{day.notes}</p>
                  ) : null}
                </div>

                {user ? (
                  <form action={toggleReadingDayAction} className="shrink-0">
                    <input type="hidden" name="planId" value={plan.id} />
                    <input type="hidden" name="slug" value={plan.slug} />
                    <input type="hidden" name="dayNumber" value={day.dayNumber} />
                    <button
                      type="submit"
                      aria-pressed={done}
                      className={
                        done
                          ? "inline-flex min-h-8 items-center rounded-full border border-border-strong px-2.5 text-[0.65rem] text-text-2 hover:bg-surface-2"
                          : "inline-flex min-h-8 items-center rounded-full bg-royal px-2.5 text-[0.65rem] font-medium text-white hover:bg-royal-ink"
                      }
                    >
                      {done ? "Undo" : "Done"}
                    </button>
                  </form>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
