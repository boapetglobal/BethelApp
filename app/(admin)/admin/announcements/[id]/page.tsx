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
  deleteAnnouncementAction,
  publishAnnouncementAction,
  unpublishAnnouncementAction,
  updateAnnouncementAction,
} from "@/app/(admin)/admin/announcements/actions";
import { getAdminAccess } from "@/lib/auth/session";
import { getAdminAnnouncement } from "@/lib/services/announcements";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit announcement" };
export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;
type Query = Promise<{ saved?: string; error?: string }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SAVED: Record<string, string> = {
  updated: "Announcement updated.",
  unpublished: "Announcement unpublished — it is back to draft.",
  published: "Announcement published.",
};

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the announcement a title.",
  message: "Write the announcement.",
  invalid: "The announcement could not be found.",
  save: "The announcement could not be saved.",
  config: "The database is not configured.",
};

export default async function EditAnnouncementPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Query;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("announcement:update")) {
    return (
      <Notice tone="warning" title="You do not have access to edit announcements">
        <p>Editing is limited to the church and event admin roles.</p>
      </Notice>
    );
  }

  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();

  const announcement = await getAdminAnnouncement(id);
  if (!announcement) notFound();

  const canPublish = access.permissions.has("announcement:publish");
  const canDelete = access.permissions.has("announcement:delete");
  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;
  const status =
    announcement.status === "published" || announcement.status === "archived"
      ? announcement.status
      : "draft";

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/announcements" className="font-medium text-royal hover:underline">
          Announcements
        </Link>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl tracking-tight text-text">{announcement.title}</h1>
            <Badge tone={announcement.status === "published" ? "success" : "neutral"}>
              {announcement.status}
            </Badge>
          </div>
          <p className="text-xs text-text-2">
            {announcement.publishedAt
              ? `Published ${formatInTimeZone(
                  announcement.publishedAt,
                  CHURCH_TIMEZONE,
                  "d MMM yyyy · HH:mm",
                )}`
              : "Not published yet"}
          </p>
        </div>
        {announcement.status === "published" ? (
          <Link
            href="/announcements"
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
        action={updateAnnouncementAction}
        className="grid gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:grid-cols-2"
      >
        <input type="hidden" name="id" value={announcement.id} />

        <div className="sm:col-span-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            name="title"
            defaultValue={announcement.title}
            required
            minLength={3}
            maxLength={200}
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="message">Message</Label>
          <textarea
            id="message"
            name="message"
            defaultValue={announcement.message}
            rows={6}
            required
            minLength={3}
            maxLength={8000}
            className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
        </div>

        <div>
          <Label htmlFor="priority">Priority</Label>
          <select
            id="priority"
            name="priority"
            defaultValue={announcement.priority}
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
          >
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>

        <div>
          <Label htmlFor="expiresAt">Expires (optional)</Label>
          <Input
            id="expiresAt"
            name="expiresAt"
            type="date"
            defaultValue={
              announcement.expiresAt
                ? formatInTimeZone(announcement.expiresAt, CHURCH_TIMEZONE, "yyyy-MM-dd")
                : ""
            }
          />
          <p className="mt-1 text-[0.65rem] text-text-2">
            Stops showing at the end of this day ({CHURCH_TIMEZONE}).
          </p>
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
            <option value="published" disabled={!canPublish && announcement.status !== "published"}>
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

        <div className="flex items-end sm:col-span-2">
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

        {announcement.status === "published" && canPublish ? (
          <form action={unpublishAnnouncementAction}>
            <input type="hidden" name="id" value={announcement.id} />
            <button
              type="submit"
              className="min-h-10 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
            >
              Unpublish announcement
            </button>
            <p className="mt-1 text-[0.65rem] text-text-2">
              The announcement returns to draft and disappears from the public page and Home ticker.
            </p>
          </form>
        ) : null}

        {announcement.status !== "published" && canPublish ? (
          <form action={publishAnnouncementAction}>
            <input type="hidden" name="id" value={announcement.id} />
            <button
              type="submit"
              className="min-h-10 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
            >
              Publish announcement
            </button>
            <p className="mt-1 text-[0.65rem] text-text-2">
              Published notices appear on the public page and in the scrolling ticker on Home.
            </p>
          </form>
        ) : null}

        {canDelete ? (
          <form action={deleteAnnouncementAction}>
            <input type="hidden" name="id" value={announcement.id} />
            <ConfirmSubmit
              message={`Delete “${announcement.title}” permanently? This cannot be undone.`}
              className="min-h-10 rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] px-4 text-sm text-danger-ink hover:bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]"
            >
              Delete announcement
            </ConfirmSubmit>
            <p className="mt-1 text-[0.65rem] text-text-2">
              Deleting removes the announcement for good. Unpublish instead if you only want to
              hide it.
            </p>
          </form>
        ) : null}
      </section>
    </div>
  );
}
