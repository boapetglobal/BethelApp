import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminHymns, listHymnCategories } from "@/lib/services/hymns";
import { createHymnAction, publishHymnAction } from "./actions";

export const metadata: Metadata = { title: "Hymns" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the hymn a title.",
  lyrics: "The lyrics are too short to be useful.",
  copyright: "Add a copyright note — public domain, licensed, or the publisher's permission.",
  save: "The hymn could not be saved.",
  config: "The database is not configured.",
};

export default async function AdminHymnsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("hymn:update") && !access.permissions.has("hymn:create")) {
    return (
      <Notice tone="warning" title="You do not have access to hymns">
        <p>Hymn administration is limited to media and church admin roles.</p>
      </Notice>
    );
  }

  const [hymns, categories, query] = await Promise.all([
    listAdminHymns(),
    listHymnCategories(),
    searchParams,
  ]);

  const canCreate = access.permissions.has("hymn:create");
  const canPublish = access.permissions.has("hymn:publish");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Hymns</h1>
        <p className="mt-1 text-sm text-text-2">
          Lyrics are published only with a copyright note on file. Yoruba hymns are welcome.
        </p>
      </header>

      {query.saved ? (
        <Notice tone="success" title="Saved">
          <p>The hymn library was updated.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-text">Add a hymn</summary>

          <form action={createHymnAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="number">Hymn number</Label>
              <Input id="number" name="number" type="number" min={1} />
            </div>
            <div>
              <Label htmlFor="author">Author / composer</Label>
              <Input id="author" name="author" />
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
              <Input id="scriptureReference" name="scriptureReference" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="lyrics">Lyrics</Label>
              <textarea
                id="lyrics"
                name="lyrics"
                rows={8}
                required
                maxLength={20000}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="copyrightNote">Copyright note (required)</Label>
              <Input
                id="copyrightNote"
                name="copyrightNote"
                required
                placeholder="Public domain · CCLI 12345 · permission on file"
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

      {hymns.length === 0 ? (
        <EmptyState title="No hymns yet" description="Add the first one above. It stays a draft until published." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {hymns.map((hymn) => (
            <li key={hymn.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-text">
                  {hymn.number ? `${hymn.number}. ` : ""}
                  {hymn.title}
                </p>
                <p className="text-xs text-text-2">{hymn.author ?? "Author not listed"}</p>
              </div>
              <Badge tone={hymn.status === "published" ? "success" : "phase"}>{hymn.status}</Badge>
              {canPublish && hymn.status !== "published" ? (
                <form action={publishHymnAction}>
                  <input type="hidden" name="id" value={hymn.id} />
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
