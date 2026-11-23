import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";

/**
 * Used only while a module is genuinely not built yet.
 *
 * This is deliberately explicit: it states the phase, what will appear and
 * that nothing is loaded. It is not a fake feature and it cannot be mistaken
 * for one (§1 rules 7–9).
 */
export function PhasePlaceholder({
  phase,
  title,
  summary,
  planned,
}: {
  phase: number;
  title: string;
  summary: string;
  planned: string[];
}) {
  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-text">{title}</h1>
          <p className="mt-1 text-sm text-text-2">{summary}</p>
        </div>
        <Badge tone="phase">Phase {phase}</Badge>
      </header>

      <Notice tone="info" title="Not built yet — and not faked">
        <p>
          This module is scheduled for Phase {phase}. No content is loaded and no demo
          data is shown, so nothing here can be mistaken for live church information.
        </p>
      </Notice>

      <section aria-labelledby="planned-heading" className="space-y-2">
        <h2 id="planned-heading" className="text-sm font-semibold uppercase tracking-[0.14em] text-text-2">
          Planned in this phase
        </h2>
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {planned.map((item) => (
            <li key={item} className="px-4 py-3 text-sm text-text">
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
