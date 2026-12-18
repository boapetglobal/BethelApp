import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { BookmarkButton } from "@/components/devotional/bookmark-button";
import { ContentRenderer } from "@/lib/content/render";
import { documentText, type ContentNode } from "@/lib/content/types";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { getScripturePassage, type ScripturePassage } from "@/lib/services/bible-reference";
import {
  getNeighbourDates,
  getPublishedByDate,
  isBookmarked,
} from "@/lib/services/devotionals";
import { churchToday, formatLongDate } from "@/lib/utils";
import { isValidCalendarDate } from "@/lib/validation/devotional";

export const revalidate = 300;

type Params = Promise<{ date: string }>;

function normalizeVerseText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[*“”"'‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Ministers often paste the verse at the top of the body as well. When the
 * passage we just fetched is that same opening block, drop it so the reader
 * sees the verse once — with its number and translation link.
 */
function withoutDuplicateLeadingVerse(
  document: ContentNode,
  passage: ScripturePassage,
): ContentNode {
  const blocks = document.content ?? [];
  if (blocks.length === 0) return document;

  const firstText = normalizeVerseText(documentText(blocks[0]));
  if (firstText.length < 20) return document;

  const verseText = normalizeVerseText(
    passage.verses.map((verse) => verse.text).join(" "),
  );
  const duplicates = verseText.includes(firstText) || firstText.includes(verseText);

  return duplicates ? { ...document, content: blocks.slice(1) } : document;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { date } = await params;
  if (!isValidCalendarDate(date)) return { title: "Devotional" };

  const result = await getPublishedByDate(date);
  if (!result.ok || !result.data) return { title: "Devotional" };

  return {
    title: result.data.title,
    description: result.data.excerpt ?? undefined,
    openGraph: {
      title: result.data.title,
      description: result.data.excerpt ?? undefined,
      type: "article",
      publishedTime: result.data.publishedAt ?? undefined,
    },
  };
}

export default async function DevotionalPage({ params }: { params: Params }) {
  const { date } = await params;
  if (!isValidCalendarDate(date)) notFound();

  const [result, user] = await Promise.all([getPublishedByDate(date), getCurrentUser()]);

  if (!result.ok) {
    return (
      <Notice tone="warning" title="The devotional could not be loaded">
        <p>{result.error}</p>
      </Notice>
    );
  }

  if (!result.data) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-2xl tracking-tight text-text">No devotional for this date</h1>
        <p className="text-sm text-text-2">
          Nothing has been published for {formatLongDate(date)}. The archive lists everything that
          has.
        </p>
        <Link
          href="/devotional"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Open the archive
        </Link>
      </div>
    );
  }

  const devotional = result.data;
  const [neighbours, bookmarked, passage] = await Promise.all([
    getNeighbourDates(date),
    isBookmarked(devotional.id, user?.id ?? null),
    getScripturePassage(devotional.scriptureReference),
  ]);

  const isToday = date === churchToday();
  const content = passage
    ? withoutDuplicateLeadingVerse(devotional.contentJson, passage)
    : devotional.contentJson;

  return (
    <article className="space-y-4">
      <div className="sticky top-14 z-20 -mx-5 border-b border-border bg-bg/95 px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/devotional" className="text-xs font-medium text-royal hover:underline">
            ← Archive
          </Link>
          {isToday ? <Badge tone="success">Today</Badge> : null}
          {devotional.categoryName ? <Badge tone="neutral">{devotional.categoryName}</Badge> : null}
          <span className="ml-auto">
            <BookmarkButton
              devotionalId={devotional.id}
              initialBookmarked={bookmarked}
              signedIn={Boolean(user)}
            />
          </span>
        </div>

        <h1 className="mt-1 font-display text-base leading-snug tracking-tight text-text sm:text-lg">
          {devotional.title}
        </h1>
        <p className="truncate whitespace-nowrap text-[0.62rem] leading-relaxed text-text-2 sm:text-[0.7rem]">
          {devotional.authorName ? `By: ${devotional.authorName} · ` : ""}
          Date: {formatLongDate(date)}
          {devotional.scriptureReference ? ` · Text: ${devotional.scriptureReference}` : ""}
        </p>
      </div>

      {passage ? (
        <section className="rounded-[var(--radius-md)] border border-gold/40 bg-surface px-4 py-4">
          <p className="text-center text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-gold-ink">
            {passage.reference}
          </p>
          <div className="mt-3 space-y-2 font-serif text-[0.98rem] leading-relaxed text-text">
            {passage.verses.map((verse) => (
              <p key={`${verse.chapter}-${verse.number}`} className="text-pretty">
                <sup className="mr-1 align-super font-sans text-[0.7em] font-semibold text-text-2">
                  {verse.number}
                </sup>
                {verse.text}
              </p>
            ))}
          </div>
          <p className="mt-3 text-center text-[0.65rem] text-text-2">
            <Link href={passage.href} className="underline underline-offset-2 hover:text-royal">
              Read in {passage.versionAbbreviation}
            </Link>
          </p>
        </section>
      ) : devotional.scriptureText ? (
        <blockquote className="rounded-[var(--radius-md)] border border-gold/40 bg-surface px-4 py-3 text-center">
          <p className="font-serif text-[0.98rem] leading-relaxed text-text">
            {devotional.scriptureText}
          </p>
        </blockquote>
      ) : null}

      <div className="measure-reading mx-auto text-center [&_ol]:text-left [&_ul]:text-left">
        <ContentRenderer document={content} />
      </div>

      {devotional.reflection ? (
        <section className="measure-reading mx-auto space-y-2 text-center">
          <h2 className="font-display text-2xl text-text">Declaration</h2>
          <p className="text-[0.98rem] leading-relaxed text-text-2">{devotional.reflection}</p>
        </section>
      ) : null}

      {devotional.prayer ? (
        <section className="measure-reading mx-auto space-y-2 text-center">
          <h2 className="font-display text-2xl text-text">Prayer</h2>
          <p className="text-[0.98rem] leading-relaxed text-text-2">{devotional.prayer}</p>
        </section>
      ) : null}

      {devotional.application ? (
        <section className="measure-reading mx-auto space-y-2 text-center">
          <h2 className="font-display text-2xl text-text">Apply it</h2>
          <p className="text-[0.98rem] leading-relaxed text-text-2">{devotional.application}</p>
        </section>
      ) : null}

      <nav className="flex items-center justify-between gap-3 border-t border-border pt-5">
        {neighbours.previous ? (
          <Link
            href={`/devotional/${neighbours.previous}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Previous
          </Link>
        ) : (
          <span />
        )}
        {neighbours.next ? (
          <Link
            href={`/devotional/${neighbours.next}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
          >
            Next
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
