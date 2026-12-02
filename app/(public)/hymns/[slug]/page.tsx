import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getHymn } from "@/lib/services/hymns";

export const revalidate = 3600;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const hymn = await getHymn(slug);
  return { title: hymn ? hymn.title : "Hymn" };
}

export default async function HymnPage({ params }: { params: Params }) {
  const { slug } = await params;
  const hymn = await getHymn(slug);
  if (!hymn) notFound();

  const language = hymn.language === "yo" ? "Yoruba" : "English";
  const meta = [hymn.author, hymn.categoryName, hymn.scriptureReference].filter(Boolean).join(" · ");

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/hymns" className="font-medium text-royal hover:underline">
          Hymns
        </Link>
      </nav>

      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
          {hymn.number ? `Hymn ${hymn.number} · ${language}` : language}
        </p>
        <h1 className="font-display text-2xl leading-tight tracking-tight text-text">{hymn.title}</h1>
        {meta ? <p className="text-sm text-text-2">{meta}</p> : null}
      </header>

      <div className="reading whitespace-pre-line text-pretty">{hymn.lyrics}</div>

      {hymn.copyrightNote ? (
        <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-2">
          {hymn.copyrightNote}
        </p>
      ) : null}
    </article>
  );
}
