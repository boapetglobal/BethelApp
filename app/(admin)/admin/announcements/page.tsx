import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminAnnouncements } from "@/lib/services/announcements";
import { formatListDate } from "@/lib/utils";
import { createAnnouncementAction, publishAnnouncementAction } from "./actions";

export const metadata: Metadata = { title: "Announcements" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the announcement a title.",
  message: "Write the announcement.",
  invalid: "The announcement could not be found.",
  save: "The announcement could not be saved.",
  config: "The database is not configured.",
};

const SAVED: Record<string, string> = {
  created: "Announcement saved as a draft.",
  updated: "Announcement updated.",
  published: "Announcement published.",
  unpublished: "Announcement unpublished — it is back to draft.",
  deleted: "Announcement deleted.",
};

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (
    !access.permissions.has("announcement:update") &&
    !access.permissions.has("announcement:create")
  ) {
    return (
      <Notice tone="warning" title="You do not have access to announcements">
        <p>Announcements are managed by the church and event admin roles.</p>
      </Notice>
    );
  }

  const [items, query] = await Promise.all([listAdminAnnouncements(), searchParams]);
  const canCreate = access.permissions.has("announcement:create");
  const canPublish = access.permissions.has("announcement:publish");
  const canEdit = access.permissions.has("announcement:update");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Announcements</h1>
        <p className="mt-1 text-sm text-text-2">
          Published notices appear on the public page and in the scrolling ticker on Home.
        </p>
      </header>

      {query.saved ? (
        <Notice tone="success" title={SAVED[query.saved] ?? "Saved"}>
          <p>The announcement list was updated.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-text">New announcement</summary>
          <form action={createAnnouncementAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="message">Message</Label>
              <textarea
                id="message"
                name="message"
                rows={4}
                required
                maxLength={8000}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <Label htmlFor="priority">Priority</Label>
              <select
                id="priority"
                name="priority"
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <Label htmlFor="expiresAt">Expires (optional)</Label>
              <Input id="expiresAt" name="expiresAt" type="date" />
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

      {items.length === 0 ? (
        <EmptyState title="No announcements" description="Create one above, then publish it." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text">{item.title}</p>
                <p className="truncate text-xs text-text-2">
                  {item.message}
                </p>
                <p className="mt-0.5 text-[0.68rem] text-text-2">
                  {item.publishedAt ? `Published ${formatListDate(item.publishedAt)}` : "Not published"}
                  {item.priority !== "normal" ? ` · ${item.priority} priority` : ""}
                  {item.expiresAt ? ` · Expires ${formatListDate(item.expiresAt)}` : ""}
                </p>
              </div>
              <Badge tone={item.status === "published" ? "success" : "phase"}>{item.status}</Badge>
              {canEdit ? (
                <Link
                  href={`/admin/announcements/${item.id}`}
                  className="inline-flex min-h-9 items-center rounded-full border border-border-strong px-3 text-xs text-text hover:bg-surface-2"
                >
                  Edit
                </Link>
              ) : null}
              {canPublish && item.status !== "published" ? (
                <form action={publishAnnouncementAction}>
                  <input type="hidden" name="id" value={item.id} />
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
