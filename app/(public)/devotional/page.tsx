import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";

import { DevotionalCard } from "@/components/devotional/devotional-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { listPublished } from "@/lib/services/devotionals";
import { churchToday } from "@/lib/utils";

export const metadata: Metadata = { title: "Devotional archive" };
export const revalidate = 300;

const PAGE_SIZE = 12;

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; year?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);
  const yearNumber = Number(params.year);
  const year = Number.isInteger(yearNumber) && yearNumber > 1990 ? yearNumber : undefined;
  const page = Math.max(Number(params.page) || 1, 1);

  const result = await listPublished({
    query,
    year,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const thisYear = Number(churchToday().slice(0, 4));
  const years = Array.from({ length: 4 }, (_, index) => thisYear - index);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Devotional archive</h1>
        <p className="mt-1 text-sm text-text-2">
          Every published devotional, newest first. Dates are the church calendar, not your device
          clock.
        </p>
      </header>

      <form action="/devotional" method="get" role="search" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          Search devotionals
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
            placeholder="Search by title, scripture or word"
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface pl-9 pr-3 text-base text-text placeholder:text-text-2"
          />
        </div>
        {year ? <input type="hidden" name="year" value={year} /> : null}
        <button
          type="submit"
          className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">Year</span>
        <Link
          href={query ? `/devotional?q=${encodeURIComponent(query)}` : "/devotional"}
          className={`rounded-full border px-3 py-1 text-sm ${
            year === undefined ? "border-royal text-royal-ink" : "border-border-strong text-text-2"
          }`}
        >
          All
        </Link>
        {years.map((option) => (
          <Link
            key={option}
            href={`/devotional?year=${option}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
            className={`rounded-full border px-3 py-1 text-sm ${
              year === option ? "border-royal text-royal-ink" : "border-border-strong text-text-2"
            }`}
          >
            {option}
          </Link>
        ))}
      </div>

      {!result.ok ? (
        <Notice tone="warning" title="The archive could not be loaded">
          <p>{result.error}</p>
        </Notice>
      ) : result.data.items.length === 0 ? (
        <EmptyState
          title={query ? "No devotionals match that search" : "No devotionals published yet"}
          description={
            query
              ? "Try a shorter phrase, a scripture reference, or clear the search."
              : "Once the devotional editor publishes the first entry, it appears here automatically."
          }
        />
      ) : (
        <>
          <p className="text-sm text-text-2">
            {result.data.total} {result.data.total === 1 ? "devotional" : "devotionals"}
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {result.data.items.map((devotional) => (
              <li key={devotional.id}>
                <DevotionalCard devotional={devotional} compact />
              </li>
            ))}
          </ul>

          <nav aria-label="Archive pages" className="flex items-center justify-between gap-3">
            {page > 1 ? (
              <Link
                href={`/devotional?page=${page - 1}${year ? `&year=${year}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] border border-border-strong px-4 text-sm hover:bg-surface-2"
              >
                Newer
              </Link>
            ) : (
              <span />
            )}
            {page * PAGE_SIZE < result.data.total ? (
              <Link
                href={`/devotional?page=${page + 1}${year ? `&year=${year}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] border border-border-strong px-4 text-sm hover:bg-surface-2"
              >
                Older
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </>
      )}
    </div>
  );
}
