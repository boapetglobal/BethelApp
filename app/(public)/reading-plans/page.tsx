import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { listReadingPlans } from "@/lib/services/reading-plans";

export const metadata: Metadata = { title: "Reading Plans" };
export const dynamic = "force-dynamic";

export default async function ReadingPlansPage() {
  const plans = await listReadingPlans();

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="font-display text-2xl tracking-tight text-text">Reading Plans</h1>
        <p className="text-sm text-text-2">
          Short guided journeys through scripture. Your progress is saved to your account.
        </p>
      </header>

      {plans.length === 0 ? (
        <EmptyState
          icon={<BookOpen aria-hidden="true" className="size-5" />}
          title="No reading plans published yet"
          description="Plans prepared by the church will appear here."
        />
      ) : (
        <ul className="space-y-2.5">
          {plans.map((plan) => {
            const percent =
              plan.dayCount > 0
                ? Math.min(100, Math.round((plan.completedCount / plan.dayCount) * 100))
                : 0;
            const done = plan.dayCount > 0 && plan.completedCount >= plan.dayCount;
            return (
              <li key={plan.id}>
                <Link
                  href={`/reading-plans/${plan.slug}`}
                  className="block rounded-[var(--radius-lg)] border border-border bg-surface p-3.5 transition-colors hover:border-border-strong hover:bg-surface-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text">{plan.title}</p>
                      {plan.description ? (
                        <p className="mt-0.5 line-clamp-2 text-[0.72rem] leading-snug text-text-2">
                          {plan.description}
                        </p>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-[0.65rem] tabular-nums text-text-2">
                      {plan.dayCount} {plan.dayCount === 1 ? "day" : "days"}
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-royal"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[0.65rem] text-text-2">
                    <span>
                      {plan.completedCount} of {plan.dayCount} complete
                    </span>
                    <span className="font-medium text-royal">
                      {done ? "Completed" : plan.completedCount > 0 ? "Continue" : "Start"}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
