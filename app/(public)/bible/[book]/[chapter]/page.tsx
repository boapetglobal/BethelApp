import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { ChapterStrip } from "@/components/bible/chapter-strip";
import { ReadingSurface } from "@/components/bible/reading-surface";
import { VerseActions } from "@/components/bible/verse-actions";
import { VersionSwitcher } from "@/components/bible/version-switcher";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getBook,
  getChapter,
  listVersions,
  pickVersion,
} from "@/lib/services/bible";
import { getChapterPersonal } from "@/lib/services/bible-personal";

export const revalidate = 3600;

type Params = Promise<{ book: string; chapter: string }>;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ v?: string }>;
}): Promise<Metadata> {
  const [{ book, chapter }, query, versions] = await Promise.all([
    params,
    searchParams,
    listVersions(),
  ]);
  const found = await getBook(book);
  const version = pickVersion(versions, query.v);
  if (!found || !version) return { title: "Bible" };

  return {
    title: `${found.name} ${chapter} · ${version.abbreviation}`,
    description: `${found.name} chapter ${chapter}, ${version.name}.`,
  };
}

export default async function ChapterPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ v?: string }>;
}) {
  const [{ book, chapter }, query, versions] = await Promise.all([
    params,
    searchParams,
    listVersions(),
  ]);

  const found = await getBook(book);
  if (!found) notFound();

  const number = Number(chapter);
  if (!Number.isInteger(number) || number < 1 || number > found.chapterCount) notFound();

  const version = pickVersion(versions, query.v);
  if (!version) notFound();

  // Pass OSIS code for API.Bible proxied versions; UUID for bundled versions
  const bookIdForChapter =
    version.storageMode === "proxied" && version.provider === "api_bible"
      ? found.osis
      : found.id;
  const data = await getChapter(version.id, bookIdForChapter, number);
  if (!data) {
    if (version.storageMode === "proxied") {
      return (
        <div className="space-y-4">
          <nav aria-label="Breadcrumb" className="text-sm text-text-2">
            <Link href={`/bible?v=${version.code}`} className="hover:underline">Bible</Link>
            <span aria-hidden="true"> / </span>
            <Link href={`/bible/${found.osis.toLowerCase()}?v=${version.code}`} className="hover:underline">{found.name}</Link>
            <span aria-hidden="true"> / </span>
            <span className="text-text">{number}</span>
          </nav>
          <h1 className="font-display text-2xl tracking-tight text-text">{found.name} {number}</h1>
          <VersionSwitcher versions={versions} currentCode={version.code} path={`/bible/${found.osis.toLowerCase()}/${number}`} />
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-sm text-text-2">
            <p className="font-medium text-text">This chapter couldn&rsquo;t be loaded right now.</p>
            <p className="mt-2">
              {version.name} is provided online through a licensed Bible provider. Please check your connection and try again.
              If this keeps happening, the server may be missing the Bible API configuration.
            </p>
          </div>
        </div>
      );
    }
    notFound();
  }

  const user = await getCurrentUser();
  const personal = await getChapterPersonal(version.id, found.id, number, user?.id ?? null);

  const copyText = data.verses.map((verse) => `${verse.number} ${verse.text}`).join("\n");
  const path = `/bible/${found.osis.toLowerCase()}/${number}`;
  const canCopyChapter = version.allowCopy && !["kjv", "yor"].includes(version.code);

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href={`/bible?v=${version.code}`} className="hover:underline">
          Bible
        </Link>
        <span aria-hidden="true"> / </span>
        <Link
          href={`/bible/${found.osis.toLowerCase()}?v=${version.code}`}
          className="hover:underline"
        >
          {found.name}
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-text">{number}</span>
      </nav>

      <ChapterStrip
        bookPath={`/bible/${found.osis.toLowerCase()}`}
        chapterCount={found.chapterCount}
        current={number}
        versionCode={version.code}
      />

      <header className="space-y-2">
        <h1 className="font-display text-2xl tracking-tight text-text">
          {found.name} {number}
        </h1>
      </header>

      <ReadingSurface
        copyText={copyText}
        canCopy={canCopyChapter}
        label={`${found.name} ${number}`}
        topContent={<VersionSwitcher versions={versions} currentCode={version.code} path={path} />}
      >
        <div className="space-y-3">
          {data.verses.map((verse) => (
            <VerseActions
              key={verse.number}
              versionId={version.id}
              bookId={found.id}
              chapter={number}
              verse={verse.number}
              text={verse.text}
              highlighted={personal.highlights.has(verse.number)}
              bookmarked={personal.bookmarks.has(verse.number)}
              note={personal.notes.get(verse.number) ?? null}
              signedIn={Boolean(user)}
              allowCopy={version.allowCopy}
            >
              <p id={`v${verse.number}`} className="scroll-mt-20 text-pretty">
                <sup className="mr-1.5 align-super font-sans text-[0.7em] font-semibold text-text-2">
                  {verse.number}
                </sup>
                {verse.text}
              </p>
            </VerseActions>
          ))}
        </div>
      </ReadingSurface>

      <nav className="flex items-center justify-between gap-3 border-t border-border pt-5">
        {number > 1 ? (
          <Link
            href={`${path.replace(/\/\d+$/, `/${number - 1}`)}?v=${version.code}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {found.name} {number - 1}
          </Link>
        ) : (
          <span />
        )}

        {number < found.chapterCount ? (
          <Link
            href={`${path.replace(/\/\d+$/, `/${number + 1}`)}?v=${version.code}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
          >
            {found.name} {number + 1}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <p className="text-xs">
        <Link
          href={`/bible/${found.osis.toLowerCase()}?v=${version.code}`}
          className="text-text-2 underline underline-offset-2"
        >
          Source &amp; licence
        </Link>
      </p>
    </article>
  );
}
