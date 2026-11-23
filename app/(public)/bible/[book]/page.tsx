import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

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
  return { title: found ? found.name : "Bible" };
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
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href={`/bible?v=${version.code}`} className="font-medium text-royal hover:underline">
          Bible
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-text">{found.name}</span>
      </nav>

      <header className="space-y-3">
        <h1 className="font-display text-3xl tracking-tight text-text">{found.name}</h1>
        <p className="text-sm text-text-2">
          {found.chapterCount} chapters in the {version.name}.
        </p>
        <VersionSwitcher
          versions={versions}
          currentCode={version.code}
          path={`/bible/${found.osis.toLowerCase()}`}
        />
      </header>

      <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10">
        {chapters.map((chapter) => (
          <li key={chapter}>
            <Link
              href={`/bible/${found.osis.toLowerCase()}/${chapter}?v=${version.code}`}
              className="flex min-h-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-surface text-sm tabular-nums text-text transition-colors hover:border-border-strong hover:bg-surface-2"
            >
              {chapter}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
