import type { Metadata } from "next";
import Link from "next/link";
import { BookMarked } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookmarks" };
export const dynamic = "force-dynamic";

type DevotionalRow = {
  devotionals:
    | { title: string; devotional_date: string; excerpt: string | null }
    | Array<{ title: string; devotional_date: string; excerpt: string | null }>
    | null;
};

type VerseRow = {
  chapter: number;
  verse: number;
  bible_versions:
    | { code: string; abbreviation: string }
    | Array<{ code: string; abbreviation: string }>
    | null;
  bible_books: { name: string; osis_code: string } | Array<{ name: string; osis_code: string }> | null;
};

const first = <T,>(value: T | T[] | null): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : value;

export default async function BookmarksPage() {
  const user = await requireUser("/profile/bookmarks");
  const supabase = await createClient();

  const [devotionalResult, verseResult] = supabase
    ? await Promise.all([
        supabase
          .from("devotional_bookmarks")
          .select("created_at, devotionals ( title, devotional_date, excerpt )")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("bible_bookmarks")
          .select("chapter, verse, created_at, bible_versions ( code, abbreviation ), bible_books ( name, osis_code )")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(200),
      ])
    : [{ data: [] }, { data: [] }];

  const devotionals = ((devotionalResult.data ?? []) as DevotionalRow[])
    .map((row) => first(row.devotionals))
    .filter((item): item is { title: string; devotional_date: string; excerpt: string | null } =>
      Boolean(item?.title && item.devotional_date),
    );

  const verses = ((verseResult.data ?? []) as VerseRow[])
    .map((row) => ({
      chapter: row.chapter,
      verse: row.verse,
      version: first(row.bible_versions),
      book: first(row.bible_books),
    }))
    .filter((row) => Boolean(row.book && row.version));

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/profile" className="font-medium text-royal hover:underline">
          Profile
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Bookmarks</h1>
        <p className="mt-1 text-sm text-text-2">Verses and devotionals you saved.</p>
      </header>

      <section aria-labelledby="verses-heading" className="space-y-2">
        <h2 id="verses-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-text-2">
          Bible verses
        </h2>
        {verses.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface px-3.5 py-3 text-xs text-text-2">
            No verse bookmarks yet. Tap ⋯ beside a verse in the reader and choose Bookmark.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {verses.map((row) => (
              <li key={`${row.book!.osis_code}-${row.chapter}-${row.verse}-${row.version!.code}`}>
                <Link
                  href={`/bible/${row.book!.osis_code.toLowerCase()}/${row.chapter}?v=${row.version!.code}#v${row.verse}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <span className="text-sm text-text">
                    {row.book!.name} {row.chapter}:{row.verse}
                  </span>
                  <span className="text-xs font-medium text-text-2">{row.version!.abbreviation}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="devotionals-heading" className="space-y-2">
        <h2 id="devotionals-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-text-2">
          Devotionals
        </h2>
        {devotionals.length === 0 ? (
          <EmptyState
            compact
            icon={<BookMarked aria-hidden="true" className="size-5" />}
            title="No saved devotionals"
            description="Tap Save while reading a devotional and it appears here."
          />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {devotionals.map((item) => (
              <li key={item.devotional_date}>
                <Link
                  href={`/devotional/${item.devotional_date}`}
                  className="block px-4 py-3 transition-colors hover:bg-surface-2"
                >
                  <p className="text-[0.65rem] uppercase tracking-[0.16em] text-text-2">
                    {formatLongDate(item.devotional_date)}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-text">{item.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
