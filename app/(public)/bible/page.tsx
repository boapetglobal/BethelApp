import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { VersionSwitcher } from "@/components/bible/version-switcher";
import { Notice } from "@/components/ui/notice";
import { listBooks, listVersions, pickVersion } from "@/lib/services/bible";

export const metadata: Metadata = { title: "Bible" };
export const revalidate = 3600;

export default async function BiblePage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string }>;
}) {
  const params = await searchParams;
  const [versions, books] = await Promise.all([listVersions(), listBooks()]);
  const version = pickVersion(versions, params.v);

  if (!version) {
    return (
      <Notice tone="setup" title="No Bible translation is available yet">
        <p>
          The Bible schema is installed but no public-domain text has been imported. Run{" "}
          <code className="rounded bg-surface-2 px-1.5 py-0.5">scripts/import-bible.mjs</code>{" "}
          with a public-domain source, then reload.
        </p>
      </Notice>
    );
  }

  const oldTestament = books.filter((book) => book.testament === "ot");
  const newTestament = books.filter((book) => book.testament === "nt");

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="font-display text-2xl tracking-tight text-text">Bible</h1>
        <VersionSwitcher versions={versions} currentCode={version.code} path="/bible" />

        <form
          action="/bible/search"
          method="get"
          className="rounded-[var(--radius-xl)] bg-navy px-4 py-5 text-center"
        >
          <h2 className="font-display text-xl leading-tight text-white">What&apos;s on your heart?</h2>
          <div className="mt-3 flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5">
            <label htmlFor="bible-search" className="sr-only">
              Search the Bible
            </label>
            <input
              id="bible-search"
              name="q"
              type="search"
              placeholder="Ask the Bible…"
              className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-white placeholder:text-white/60 focus:outline-none"
            />
            <input type="hidden" name="v" value={version.code} />
            <button
              type="submit"
              aria-label="Search"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold text-lg font-semibold leading-none text-navy"
            >
              →
            </button>
          </div>
        </form>

        <Link
          href="/reading-plans"
          className="flex items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text transition-colors hover:border-border-strong hover:bg-surface-2"
        >
          <span className="flex items-center gap-2">
            <BookOpen aria-hidden="true" className="size-4 text-royal" />
            Reading plans
          </span>
          <span className="text-xs text-text-2">Guided journeys →</span>
        </Link>
      </header>

      {[
        { title: "Old Testament", books: oldTestament },
        { title: "New Testament", books: newTestament },
      ].map((group) => (
        <section key={group.title} aria-labelledby={`group-${group.title}`} className="space-y-3">
          <h2
            id={`group-${group.title}`}
            className="text-sm font-semibold uppercase tracking-[0.14em] text-text-2"
          >
            {group.title}
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {group.books.map((book) => (
              <li key={book.id}>
                <Link
                  href={`/bible/${book.osis.toLowerCase()}?v=${version.code}`}
                  className="flex min-h-12 items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-text transition-colors hover:border-border-strong hover:bg-surface-2"
                >
                  <span>{book.name}</span>
                  <span className="text-xs tabular-nums text-text-2">{book.chapterCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-2">
        {version.attributionHtml ?? `${version.name} — public domain.`}
      </p>
    </div>
  );
}
