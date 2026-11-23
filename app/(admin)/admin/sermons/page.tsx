import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminSermons, listSermonCategories } from "@/lib/services/sermons";
import { formatListDate } from "@/lib/utils";
import { createSermonAction, publishSermonAction } from "./actions";

export const metadata: Metadata = { title: "Sermons" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the sermon a title of at least 3 characters.",
  audio: "The audio link must start with https://.",
  save: "The sermon could not be saved.",
  config: "The database is not configured.",
};

export default async function AdminSermonsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("sermon:update") && !access.permissions.has("sermon:create")) {
    return (
      <Notice tone="warning" title="You do not have access to sermons">
        <p>Media administration is limited to the media and church admin roles.</p>
      </Notice>
    );
  }

  const [sermons, categories, query] = await Promise.all([
    listAdminSermons(),
    listSermonCategories(),
    searchParams,
  ]);

  const canCreate = access.permissions.has("sermon:create");
  const canPublish = access.permissions.has("sermon:publish");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Sermons</h1>
        <p className="mt-1 text-sm text-text-2">
          Add the audio link, save as a draft, then publish. Only published sermons appear in the
          app.
        </p>
      </header>

      {query.saved ? (
        <Notice tone="success" title="Saved">
          <p>The library was updated.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-text">Add a sermon</summary>

          <form action={createSermonAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="speaker">Speaker</Label>
              <Input id="speaker" name="speaker" />
            </div>
            <div>
              <Label htmlFor="preachedAt">Preached on</Label>
              <Input id="preachedAt" name="preachedAt" type="date" />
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
              <Label htmlFor="scriptureReference">Scripture</Label>
              <Input id="scriptureReference" name="scriptureReference" placeholder="John 3:16" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="audioUrl">Audio URL (https)</Label>
              <Input id="audioUrl" name="audioUrl" placeholder="https://…/sermon.mp3" />
              <p className="mt-1 text-xs text-text-2">
                Audio is hosted externally (R2, Stream or your podcast host). Only the link is stored.
              </p>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="thumbnailUrl">Artwork URL (optional)</Label>
              <Input id="thumbnailUrl" name="thumbnailUrl" placeholder="https://…" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={4000}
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
          <FieldError>{undefined}</FieldError>
        </details>
      ) : null}

      {sermons.length === 0 ? (
        <EmptyState
          title="No sermons yet"
          description="Add the first one above. It stays a draft until you publish it."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {sermons.map((sermon) => (
            <li key={sermon.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text">{sermon.title}</p>
                <p className="text-xs text-text-2">
                  {sermon.speaker ?? "No speaker"}
                  {sermon.preachedAt ? ` · ${formatListDate(sermon.preachedAt)}` : ""}
                  {sermon.audioUrl ? "" : " · no audio attached"}
                </p>
              </div>
              <Badge tone={sermon.status === "published" ? "success" : "phase"}>{sermon.status}</Badge>
              {canPublish && sermon.status !== "published" ? (
                <form action={publishSermonAction}>
                  <input type="hidden" name="id" value={sermon.id} />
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
