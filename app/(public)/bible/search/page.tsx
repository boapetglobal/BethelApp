import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { listVersions, pickVersion } from "@/lib/services/bible";
import { searchBible } from "@/lib/services/bible-personal";

export const metadata: Metadata = { title: "Bible search" };
export const dynamic = "force-dynamic";

export default async function BibleSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; v?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 120);

  const versions = await listVersions();
  const version = pickVersion(versions, params.v);
  if (!version) {
    return (
      <p className="text-sm text-text-2">
        No translation is available yet. Import a public-domain text first.
      </p>
    );
  }

  const hits = query.length >= 2 ? await searchBible(version.id, query, 30) : [];

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <nav aria-label="Breadcrumb" className="text-sm text-text-2">
          <Link href={`/bible?v=${version.code}`} className="font-medium text-royal hover:underline">
            Bible
          </Link>
          <span aria-hidden="true"> / </span>
          <span className="text-text">Search</span>
        </nav>
        <h1 className="font-display text-3xl tracking-tight text-text">Search {version.abbreviation}</h1>
      </header>

      <form action="/bible/search" method="get" role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search scripture
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="e.g. living water, peace, shepherd"
          className="min-h-11 flex-1 rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-base text-text placeholder:text-text-2"
        />
        <input type="hidden" name="v" value={version.code} />
        <button
          type="submit"
          className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Search
        </button>
      </form>

      {query.length < 2 ? (
        <p className="text-sm text-text-2">Enter at least two characters.</p>
      ) : hits.length === 0 ? (
        <EmptyState
          title="No verses matched"
          description="Try a shorter phrase. Search is word-based, so “shepherd” finds more than “the shepherd and his staff”."
        />
      ) : (
        <>
          <p className="text-sm text-text-2">
            {hits.length} {hits.length === 1 ? "result" : "results"} in {version.abbreviation}
          </p>
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {hits.map((hit) => (
              <li key={`${hit.osis}-${hit.chapter}-${hit.verse}`} className="px-4 py-3">
                <Link
                  href={`/bible/${hit.osis.toLowerCase()}/${hit.chapter}?v=${version.code}#v${hit.verse}`}
                  className="font-medium text-royal hover:underline"
                >
                  {hit.bookName} {hit.chapter}:{hit.verse}
                </Link>
                <p className="mt-1 text-sm leading-relaxed text-text-2">{hit.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="text-xs text-text-2">
        {version.attributionHtml ?? `${version.name} — public domain.`}
      </p>
    </div>
  );
}
