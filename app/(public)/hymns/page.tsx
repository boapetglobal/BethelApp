import type { Metadata } from "next";
import Link from "next/link";
import { Music4, Search } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { listHymns } from "@/lib/services/hymns";

export const metadata: Metadata = { title: "Hymns" };
export const revalidate = 3600;

const LANGUAGES = [
  { key: null, label: "All" },
  { key: "en", label: "English" },
  { key: "yo", label: "Yoruba" },
] as const;

function hrefFor(language: string | null, query: string) {
  const params = new URLSearchParams();
  if (language) params.set("lang", language);
  if (query) params.set("q", query);
  const search = params.toString();
  return search ? `/hymns?${search}` : "/hymns";
}

export default async function HymnsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; lang?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 60);
  const language = params.lang === "en" || params.lang === "yo" ? params.lang : undefined;
  const hymns = await listHymns(query, language);

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <h1 className="font-display text-2xl tracking-tight text-text">Hymns</h1>
        <p className="text-sm text-text-2">Christ Apostolic Church hymns, in English and Yoruba.</p>

        <nav aria-label="Hymn language" className="flex flex-wrap gap-1.5">
          {LANGUAGES.map((item) => {
            const active = (item.key ?? undefined) === language;
            return (
              <Link
                key={item.label}
                href={hrefFor(item.key, query)}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "inline-flex min-h-8 items-center whitespace-nowrap rounded-full bg-royal px-3 text-xs font-medium text-white"
                    : "inline-flex min-h-8 items-center whitespace-nowrap rounded-full border border-border-strong px-3 text-xs text-text-2 hover:bg-surface-2 hover:text-text"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <form action="/hymns" method="get" role="search" className="flex gap-2">
          {language ? <input type="hidden" name="lang" value={language} /> : null}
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
              placeholder="Search by title, number or a line of the hymn"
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
          {hymns.map((hymn) => {
            const detail = [hymn.categoryName, hymn.scriptureReference].filter(Boolean).join(" · ");
            return (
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
                    <span className="block truncate text-xs text-text-2">
                      {detail || "Christ Apostolic Church Hymn Book"}
                    </span>
                  </span>
                  {language ? null : (
                    <span className="shrink-0 rounded-full border border-border px-1.5 py-0.5 text-[0.6rem] font-medium uppercase tracking-wide text-text-2">
                      {hymn.language === "yo" ? "YO" : "EN"}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
