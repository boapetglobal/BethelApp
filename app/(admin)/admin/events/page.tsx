import type { Metadata } from "next";
import Link from "next/link";
import { formatInTimeZone } from "date-fns-tz";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminEvents, listEventCategories } from "@/lib/services/events";
import { CHURCH_TIMEZONE } from "@/lib/utils";
import { createEventAction, publishEventAction } from "./actions";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the event a title.",
  start: "Choose the start date and time.",
  end: "The end must be after the start.",
  online: "The online link must start with https://.",
  invalid: "The event could not be found.",
  save: "The event could not be saved.",
  config: "The database is not configured.",
};

const SAVED: Record<string, string> = {
  created: "Event created as a draft.",
  published: "Event published.",
  updated: "Event updated.",
  unpublished: "Event unpublished.",
  deleted: "Event deleted.",
};

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("event:update") && !access.permissions.has("event:create")) {
    return (
      <Notice tone="warning" title="You do not have access to events">
        <p>Event administration is limited to event and church admin roles.</p>
      </Notice>
    );
  }

  const [events, categories, query] = await Promise.all([
    listAdminEvents(),
    listEventCategories(),
    searchParams,
  ]);

  const canCreate = access.permissions.has("event:create");
  const canPublish = access.permissions.has("event:publish");
  const canEdit = access.permissions.has("event:update");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Events</h1>
        <p className="mt-1 text-sm text-text-2">
          Times are entered in church time ({CHURCH_TIMEZONE}) and stored in UTC.
        </p>
      </header>

      {query.saved ? (
        <Notice tone="success" title={SAVED[query.saved] ?? "Saved"}>
          <p>The calendar was updated.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-text">Add an event</summary>

          <form action={createEventAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="startsAt">Starts</Label>
              <Input id="startsAt" name="startsAt" type="datetime-local" required />
            </div>
            <div>
              <Label htmlFor="endsAt">Ends (optional)</Label>
              <Input id="endsAt" name="endsAt" type="datetime-local" />
            </div>
            <div>
              <Label htmlFor="venue">Venue</Label>
              <Input id="venue" name="venue" placeholder="Main auditorium" />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Input id="address" name="address" />
            </div>
            <div>
              <Label htmlFor="categoryId">Category</Label>
              <select
                id="categoryId"
                name="categoryId"
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="onlineUrl">Online link (optional)</Label>
              <Input id="onlineUrl" name="onlineUrl" placeholder="https://…" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={8000}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Save draft
              </button>
            </div>
          </form>
        </details>
      ) : null}

      {events.length === 0 ? (
        <EmptyState title="No events yet" description="Add the first one above. It stays a draft until published." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text">{event.title}</p>
                <p className="text-xs text-text-2">
                  {formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "EEE d MMM yyyy · HH:mm")}
                  {event.venue ? ` · ${event.venue}` : ""}
                </p>
              </div>
              <Badge tone={event.status === "published" ? "success" : "neutral"}>
                {event.status}
              </Badge>
              {canEdit ? (
                <Link
                  href={`/admin/events/${event.id}`}
                  className="min-h-9 rounded-full border border-border-strong px-3 text-xs text-text hover:bg-surface-2"
                >
                  Edit
                </Link>
              ) : null}
              {canPublish && event.status !== "published" ? (
                <form action={publishEventAction}>
                  <input type="hidden" name="id" value={event.id} />
                  <button
                    type="submit"
                    className="min-h-9 rounded-full border border-border-strong px-3 text-xs text-text hover:bg-surface-2"
                  >
                    Publish
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
