import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";

import { getEvent } from "@/lib/services/events";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  return { title: event ? event.title : "Event" };
}

export default async function EventPage({ params }: { params: Params }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const starts = formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "EEEE d MMMM yyyy · HH:mm");
  const ends = event.endsAt
    ? formatInTimeZone(event.endsAt, CHURCH_TIMEZONE, "HH:mm")
    : null;

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/events" className="font-medium text-royal hover:underline">
          Events
        </Link>
      </nav>

      <header className="space-y-2">
        {event.categoryName ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
            {event.categoryName}
          </p>
        ) : null}
        <h1 className="font-display text-3xl leading-tight tracking-tight text-text">{event.title}</h1>
        <p className="text-sm text-text">
          {starts}
          {ends ? ` – ${ends}` : ""}
        </p>
        <p className="text-sm text-text-2">
          {event.venue ?? "Venue to be announced"}
          {event.address ? ` · ${event.address}` : ""}
        </p>
      </header>

      {event.description ? (
        <div className="measure-reading whitespace-pre-line text-[0.98rem] leading-relaxed text-text">
          {event.description}
        </div>
      ) : null}

      {event.onlineUrl ? (
        <a
          href={event.onlineUrl}
          rel="noopener noreferrer"
          target="_blank"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Join online
        </a>
      ) : null}

      <p className="border-t border-border pt-4 text-xs text-text-2">
        Times are shown in the church timezone ({CHURCH_TIMEZONE}). Registration and reminders
        arrive in the next phase.
      </p>
    </article>
  );
}
