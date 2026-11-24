import type { Metadata } from "next";
import Link from "next/link";
import { BookMarked } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Bookmarks" };
export const dynamic = "force-dynamic";

type Row = {
  devotionals:
    | { title: string; devotional_date: string; excerpt: string | null }
    | Array<{ title: string; devotional_date: string; excerpt: string | null }>
    | null;
};

export default async function BookmarksPage() {
  const user = await requireUser("/profile/bookmarks");
  const supabase = await createClient();

  const { data } = supabase
    ? await supabase
        .from("devotional_bookmarks")
        .select("created_at, devotionals ( title, devotional_date, excerpt )")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [] };

  const items = ((data ?? []) as Row[])
    .map((row) => {
      const relation = row.devotionals;
      return Array.isArray(relation) ? relation[0] : relation;
    })
    .filter((item): item is { title: string; devotional_date: string; excerpt: string | null } =>
      Boolean(item?.title && item.devotional_date),
    );

  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/profile" className="font-medium text-royal hover:underline">
          Profile
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Bookmarks</h1>
        <p className="mt-1 text-sm text-text-2">Devotionals you saved for later.</p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={<BookMarked aria-hidden="true" className="size-5" />}
          title="No bookmarks yet"
          description="Tap Save while reading a devotional and it will appear here."
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {items.map((item) => (
            <li key={item.devotional_date}>
              <Link
                href={`/devotional/${item.devotional_date}`}
                className="block px-4 py-3 transition-colors hover:bg-surface-2"
              >
                <p className="text-[0.65rem] uppercase tracking-[0.16em] text-text-2">
                  {formatLongDate(item.devotional_date)}
                </p>
                <p className="mt-0.5 text-sm font-medium text-text">{item.title}</p>
                {item.excerpt ? (
                  <p className="mt-0.5 line-clamp-2 text-xs text-text-2">{item.excerpt}</p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="px-1 text-xs text-text-2">
        Verse bookmarks from the Bible reader are not listed here yet.
      </p>
    </div>
  );
}
