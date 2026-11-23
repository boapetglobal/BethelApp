import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatLongDate } from "@/lib/utils";
import type { DevotionalSummary } from "@/lib/services/devotionals";

/**
 * One card, used by Home and the archive. It always has a visual: a brand-
 * tinted plate stands in when no artwork exists, so the grid never shows a
 * blank void (the defect visible in the reference app's favourites card).
 */
export function DevotionalCard({
  devotional,
  compact = false,
}: {
  devotional: DevotionalSummary;
  compact?: boolean;
}) {
  return (
    <Link
      href={`/devotional/${devotional.devotionalDate}`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition-colors hover:border-border-strong"
    >
      <div className="relative flex items-center justify-between gap-3 bg-navy px-5 py-4 text-white">
        <div className="min-w-0">
          <p className="text-[0.66rem] uppercase tracking-[0.18em] text-gold">
            {formatLongDate(devotional.devotionalDate)}
          </p>
          <h3 className="mt-1 line-clamp-2 font-display text-xl leading-snug">{devotional.title}</h3>
        </div>
        {devotional.categoryName ? (
          <Badge tone="gold" className="shrink-0">
            {devotional.categoryName}
          </Badge>
        ) : null}
      </div>

      <div className={compact ? "px-5 py-4" : "px-5 py-5"}>
        {devotional.scriptureReference ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
            {devotional.scriptureReference}
          </p>
        ) : null}
        {devotional.excerpt ? (
          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-text-2">
            {devotional.excerpt}
          </p>
        ) : null}
        <p className="mt-3 text-sm font-medium text-royal group-hover:underline">Read now</p>
      </div>
    </Link>
  );
}
