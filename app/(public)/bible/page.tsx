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
  searchParams: Promise<{ v?: string; t?: string }>;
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

  const testament = params.t === "nt" ? "nt" : "ot";
  const oldTestament = books.filter((book) => book.testament === "ot");
  const newTestament = books.filter((book) => book.testament === "nt");
  const selected = testament === "nt" ? newTestament : oldTestament;
  const tabClass = (active: boolean) =>
    `flex min-h-9 items-center justify-center rounded-full text-xs font-medium ${
      active ? "bg-royal text-white" : "text-text-2 hover:bg-surface-2 hover:text-text"
    }`;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl tracking-tight text-text">Bible</h1>

      {/* Pins at the red line: the translation switch stays in reach. */}
      <div
        data-testid="bible-translation-bar"
        className="sticky top-14 z-20 -mx-5 border-b border-border bg-bg/95 px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8"
      >
        <VersionSwitcher
          versions={versions}
          currentCode={version.code}
          path="/bible"
          extraQuery={testament === "nt" ? { t: "nt" } : {}}
        />
      </div>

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

      <div
        data-testid="bible-testament-tabs"
        className="sticky top-[5.95rem] z-10 -mx-5 bg-bg/95 px-5 pb-2 backdrop-blur-md sm:-mx-8 sm:px-8"
      >
        <nav
          aria-label="Testament"
          className="grid grid-cols-2 gap-1 rounded-full border border-border-strong p-1"
        >
          <Link
            href={`/bible?t=ot&v=${version.code}`}
            aria-current={testament === "ot" ? "page" : undefined}
            className={tabClass(testament === "ot")}
          >
            Old Testament
          </Link>
          <Link
            href={`/bible?t=nt&v=${version.code}`}
            aria-current={testament === "nt" ? "page" : undefined}
            className={tabClass(testament === "nt")}
          >
            New Testament
          </Link>
        </nav>
      </div>

      <ul
        aria-label={testament === "nt" ? "New Testament books" : "Old Testament books"}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
      >
        {selected.map((book) => (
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
    </div>
  );
}
