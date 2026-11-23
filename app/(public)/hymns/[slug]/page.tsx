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

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/hymns" className="font-medium text-royal hover:underline">
          Hymns
        </Link>
      </nav>

      <header className="space-y-1">
        {hymn.number ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
            Hymn {hymn.number}
          </p>
        ) : null}
        <h1 className="font-display text-3xl leading-tight tracking-tight text-text">{hymn.title}</h1>
        <p className="text-sm text-text-2">
          {hymn.author ?? "Author not listed"}
          {hymn.categoryName ? ` · ${hymn.categoryName}` : ""}
        </p>
        {hymn.scriptureReference ? (
          <p className="text-sm text-royal">{hymn.scriptureReference}</p>
        ) : null}
      </header>

      <div className="reading whitespace-pre-line">{hymn.lyrics}</div>

      {hymn.copyrightNote ? (
        <p className="border-t border-border pt-4 text-xs leading-relaxed text-text-2">
          {hymn.copyrightNote}
        </p>
      ) : null}
    </article>
  );
}
