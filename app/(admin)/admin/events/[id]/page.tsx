import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";

import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import {
  deleteEventAction,
  unpublishEventAction,
  updateEventAction,
} from "@/app/(admin)/admin/events/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { getAdminEvent, listEventCategories } from "@/lib/services/events";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit event" };
export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

const SAVED: Record<string, string> = {
  updated: "Event updated.",
  unpublished: "Event unpublished — it is back to draft.",
};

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

export default async function EditEventPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("event:update")) {
    return (
      <Notice tone="warning" title="You do not have access to edit events">
        <p>Editing is limited to event and church admin roles.</p>
      </Notice>
    );
  }

  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [event, categories] = await Promise.all([getAdminEvent(id), listEventCategories()]);
  if (!event) notFound();

  const canPublish = access.permissions.has("event:publish");
  const canDelete = access.permissions.has("event:delete");
  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;
  const status =
    event.status === "published" || event.status === "archived" ? event.status : "draft";

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/events" className="font-medium text-royal hover:underline">
          Events
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl tracking-tight text-text">{event.title}</h1>
            <Badge tone={event.status === "published" ? "success" : "neutral"}>
              {event.status}
            </Badge>
          </div>
          <p className="text-xs text-text-2">
            {formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "EEE d MMM yyyy · HH:mm")}
            {event.venue ? ` · ${event.venue}` : ""}
          </p>
        </div>
        {event.status === "published" ? (
          <Link
            href={`/events/${event.slug}`}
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

      <form
        action={updateEventAction}
        className="grid gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:grid-cols-2"
      >
        <input type="hidden" name="id" value={event.id} />

        <div className="sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" defaultValue={event.title} required maxLength={200} />
        </div>

        <div>
          <Label htmlFor="startsAt">Starts ({CHURCH_TIMEZONE})</Label>
          <Input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            defaultValue={formatInTimeZone(event.startsAt, CHURCH_TIMEZONE, "yyyy-MM-dd'T'HH:mm")}
            required
          />
        </div>

        <div>
          <Label htmlFor="endsAt">Ends (optional)</Label>
          <Input
            id="endsAt"
            name="endsAt"
            type="datetime-local"
            defaultValue={
              event.endsAt
                ? formatInTimeZone(event.endsAt, CHURCH_TIMEZONE, "yyyy-MM-dd'T'HH:mm")
                : ""
            }
          />
        </div>

        <div>
          <Label htmlFor="venue">Venue</Label>
          <Input id="venue" name="venue" defaultValue={event.venue ?? ""} placeholder="Main auditorium" />
        </div>

        <div>
          <Label htmlFor="address">Address</Label>
          <Input id="address" name="address" defaultValue={event.address ?? ""} />
        </div>

        <div>
          <Label htmlFor="categoryId">Category</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={event.categoryId ?? ""}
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
          <Input
            id="onlineUrl"
            name="onlineUrl"
            defaultValue={event.onlineUrl ?? ""}
            placeholder="https://…"
          />
        </div>

        <div>
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
          >
            <option value="draft">Draft</option>
            <option value="published" disabled={!canPublish && event.status !== "published"}>
              Published
            </option>
            <option value="archived">Archived</option>
          </select>
          {!canPublish ? (
            <p className="mt-1 text-[0.65rem] text-text-2">
              Your role cannot publish or unpublish.
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2 pt-6">
          <input
            id="registrationRequired"
            name="registrationRequired"
            type="checkbox"
            defaultChecked={event.registrationRequired}
            className="size-4"
          />
          <Label htmlFor="registrationRequired">Registration required</Label>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            name="description"
            defaultValue={event.description ?? ""}
            rows={5}
            maxLength={8000}
            className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Save changes
          </button>
        </div>
      </form>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">Manage</h2>

        {event.status === "published" && canPublish ? (
          <form action={unpublishEventAction}>
            <input type="hidden" name="id" value={event.id} />
            <button
              type="submit"
              className="min-h-10 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
            >
              Unpublish event
            </button>
            <p className="mt-1 text-[0.65rem] text-text-2">
              The event returns to draft and disappears from the public calendar.
            </p>
          </form>
        ) : null}

        {canDelete ? (
          <form action={deleteEventAction}>
            <input type="hidden" name="id" value={event.id} />
            <ConfirmSubmit
              message={`Delete “${event.title}” permanently? This cannot be undone.`}
              className="min-h-10 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] px-4 text-sm text-danger-ink hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"
            >
              Delete event
            </ConfirmSubmit>
            <p className="mt-1 text-[0.65rem] text-text-2">
              Deleting removes the event and its page. Unpublish instead if you only want to hide it.
            </p>
          </form>
        ) : null}
      </section>
    </div>
  );
}
