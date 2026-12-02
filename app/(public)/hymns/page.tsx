import type { Metadata } from "next";
import Link from "next/link";
import { Music4, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { listHymns } from "@/lib/services/hymns";

export const metadata: Metadata = { title: "Hymns" };
export const revalidate = 3600;

export default async function HymnsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 60);
  const hymns = await listHymns(query);

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <h1 className="font-display text-2xl tracking-tight text-text">Hymns</h1>
        <p className="text-sm text-text-2">Lyrics for worship, including Yoruba hymns.</p>

        <form action="/hymns" method="get" role="search" className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            Search hymns
          </label>
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-2"
            />
            <input
              id="q"
              name="q"
              type="search"
              defaultValue={query}
              placeholder="Search by title, author or a line of the hymn"
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface pl-9 pr-3 text-base text-text placeholder:text-text-2"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Search
          </button>
        </form>
      </header>

      {hymns.length === 0 ? (
        <EmptyState
          icon={<Music4 aria-hidden="true" className="size-5" />}
          title={query ? "No hymns match that search" : "No hymns added yet"}
          description={
            query
              ? "Try a shorter phrase or the hymn number."
              : "The church can add hymns from the admin library, including Yoruba texts."
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {hymns.map((hymn) => (
            <li key={hymn.id}>
              <Link
                href={`/hymns/${hymn.slug}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2"
              >
                <span className="w-8 shrink-0 text-right text-xs tabular-nums text-text-2">
                  {hymn.number ?? "—"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text">{hymn.title}</span>
                  <span className="block text-xs text-text-2">
                    {hymn.author ?? "Author not listed"}
                    {hymn.categoryName ? ` · ${hymn.categoryName}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
