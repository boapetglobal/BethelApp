import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { formatInTimeZone } from "date-fns-tz";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listEvents } from "@/lib/services/events";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Events" };
export const revalidate = 300;

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ scope?: string }>;
}) {
  const params = await searchParams;
  const scope = params.scope === "past" ? "past" : "upcoming";
  const events = await listEvents(scope);

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="font-display text-3xl tracking-tight text-text">Events</h1>
        <p className="text-sm text-text-2">Services, programmes and special meetings.</p>

        <div className="flex gap-2">
          <Link
            href="/events"
            aria-current={scope === "upcoming" ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${
              scope === "upcoming" ? "border-royal text-royal-ink" : "border-border-strong text-text-2"
            }`}
          >
            Upcoming
          </Link>
          <Link
            href="/events?scope=past"
            aria-current={scope === "past" ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${
              scope === "past" ? "border-royal text-royal-ink" : "border-border-strong text-text-2"
            }`}
          >
            Past
          </Link>
        </div>
      </header>

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays aria-hidden="true" className="size-5" />}
          title={scope === "upcoming" ? "Nothing scheduled yet" : "No past events"}
          description={
            scope === "upcoming"
              ? "Events appear here once published from the admin calendar."
              : "Past events will be listed here after they take place."
          }
        />
      ) : (
        <ul className="space-y-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/events/${event.slug}`}
                className="flex gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3 transition-colors hover:border-border-strong"
              >
                <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] bg-navy py-2 text-white">
                  <span className="text-[0.6rem] uppercase tracking-[0.12em] text-gold">
                    {formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "MMM")}
                  </span>
                  <span className="text-xl font-semibold leading-none">
                    {formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "d")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {event.categoryName ? <Badge tone="neutral">{event.categoryName}</Badge> : null}
                    <span className="text-xs text-text-2">
                      {formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "EEE d MMM · HH:mm")}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-text">{event.title}</p>
                  <p className="text-xs text-text-2">
                    {event.venue ?? "Venue to be announced"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
