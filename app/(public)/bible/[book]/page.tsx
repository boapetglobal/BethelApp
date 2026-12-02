import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";

import { VersionSwitcher } from "@/components/bible/version-switcher";
import { getBook, listVersions, pickVersion } from "@/lib/services/bible";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string }>;
}): Promise<Metadata> {
  const { book } = await params;
  const found = await getBook(book);
  return { title: found ? `${found.name} — chapters` : "Bible" };
}

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ book: string }>;
  searchParams: Promise<{ v?: string }>;
}) {
  const [{ book }, query] = await Promise.all([params, searchParams]);
  const found = await getBook(book);
  if (!found) notFound();

  const versions = await listVersions();
  const version = pickVersion(versions, query.v);
  if (!version) notFound();

  const chapters = Array.from({ length: found.chapterCount }, (_, index) => index + 1);

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <Link
          href={`/bible?v=${version.code}`}
          aria-label="Back to the book list"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-2 hover:bg-surface-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-display text-xl leading-tight text-text">{found.name}</h1>
          <p className="text-xs text-text-2">Chapters</p>
        </div>
      </header>

      <section className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-navy px-4 py-3.5 text-white">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-white/10 text-gold">
          <BookOpen aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-2xl leading-tight">{found.name}</p>
        </div>
        <span className="ml-auto shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.14em] text-white/80">
          {version.abbreviation}
        </span>
      </section>

      <ul className="grid grid-cols-4 gap-2">
        {chapters.map((chapter) => (
          <li key={chapter}>
            <Link
              href={`/bible/${found.osis.toLowerCase()}/${chapter}?v=${version.code}`}
              className="flex min-h-[4.25rem] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] border border-border bg-surface transition-colors hover:border-border-strong hover:bg-surface-2"
            >
              <span className="text-lg font-semibold tabular-nums text-text">{chapter}</span>
              <span className="text-[0.6rem] uppercase tracking-[0.1em] text-text-2">Chapter</span>
            </Link>
          </li>
        ))}
      </ul>

      <VersionSwitcher
        versions={versions}
        currentCode={version.code}
        path={`/bible/${found.osis.toLowerCase()}`}
      />

      <p className="border-t border-border pt-3 text-xs leading-relaxed text-text-2">
        {version.attributionHtml ?? `${version.name} — public domain.`}
      </p>
    </div>
  );
}
