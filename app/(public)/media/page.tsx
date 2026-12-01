import type { Metadata } from "next";
import Link from "next/link";
import { Headphones, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listSermons } from "@/lib/services/sermons";
import { SOCIAL, SOCIAL_LINKS } from "@/lib/social";
import { latestVideos } from "@/lib/youtube";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Media" };
export const revalidate = 300;

const CATEGORIES = [
  { slug: "", label: "All" },
  { slug: "sunday", label: "Sunday" },
  { slug: "bible_study", label: "Bible study" },
  { slug: "sunday_school", label: "Sunday school" },
  { slug: "prayer", label: "Prayer" },
  { slug: "revival", label: "Revival" },
  { slug: "youth", label: "Youth" },
];

function categoryHref(slug: string, query: string): string {
  const params = new URLSearchParams();
  if (slug) params.set("category", slug);
  if (query) params.set("q", query);
  const suffix = params.toString();
  return suffix ? `/media?${suffix}` : "/media";
}

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const category = params.category ?? "";
  const query = (params.q ?? "").trim().slice(0, 60);
  const sermons = await listSermons({ category, query });
  const videos = await latestVideos(4);

  return (
    <div className="space-y-5">
      {videos.length > 0 ? (
        <section aria-labelledby="videos-heading" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="videos-heading"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-text-2"
            >
              Latest from YouTube
            </h2>
            {SOCIAL.youtube ? (
              <a
                href={SOCIAL.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-royal hover:underline"
              >
                Channel →
              </a>
            ) : null}
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {videos.map((video) => (
              <li key={video.id}>
                <a
                  href={`https://www.youtube.com/watch?v=${video.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-video w-full rounded-[var(--radius-md)] object-cover"
                  />
                  <p className="mt-1 line-clamp-2 text-xs leading-snug text-text">{video.title}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {SOCIAL_LINKS.length > 0 ? (
        <section
          aria-labelledby="watch-heading"
          className="rounded-[var(--radius-lg)] border border-border bg-surface p-4"
        >
          <h2
            id="watch-heading"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-text-2"
          >
            Watch and follow
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.key}
                href={SOCIAL[link.key]}
                target="_blank"
                rel="noopener noreferrer"
                className={
                  link.key === "youtube"
                    ? "inline-flex min-h-10 items-center rounded-full bg-[#FF0000] px-4 text-sm font-medium text-white hover:opacity-90"
                    : "inline-flex min-h-10 items-center rounded-full border border-border-strong px-3 text-sm text-text-2 hover:text-text"
                }
              >
                {link.key === "youtube" ? "▶ Watch on YouTube" : link.label}
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-text-2">
            Full services and teachings are published on our channel.
          </p>
        </section>
      ) : null}

      <header className="space-y-3">
        <h1 className="font-display text-3xl tracking-tight text-text">Media</h1>
        <p className="text-sm text-text-2">Sermons and teachings from the ministry.</p>

        <form action="/media" method="get" role="search" className="flex gap-2">
          <label htmlFor="q" className="sr-only">
            Search sermons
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
              placeholder="Search by title or speaker"
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface pl-9 pr-3 text-base text-text placeholder:text-text-2"
            />
          </div>
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <button
            type="submit"
            className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <Link
              key={item.slug || "all"}
              href={categoryHref(item.slug, query)}
              aria-current={category === item.slug ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${
                category === item.slug
                  ? "border-royal bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] text-royal-ink"
                  : "border-border-strong text-text-2 hover:text-text"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </header>

      {sermons.length === 0 ? (
        <EmptyState
          icon={<Headphones aria-hidden="true" className="size-5" />}
          title={query || category ? "Nothing matches that filter" : "No sermons published yet"}
          description={
            query || category
              ? "Try a different search or clear the filters."
              : "Sermons appear here as soon as they are published from the admin library."
          }
        />
      ) : (
        <ul className="space-y-3">
          {sermons.map((sermon) => (
            <li key={sermon.id}>
              <Link
                href={`/media/${sermon.slug}`}
                className="flex gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3 transition-colors hover:border-border-strong"
              >
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-navy text-gold">
                  {sermon.thumbnailUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sermon.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                  ) : (
                    <Headphones aria-hidden="true" className="size-6" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {sermon.categoryName ? <Badge tone="neutral">{sermon.categoryName}</Badge> : null}
                    {sermon.preachedAt ? (
                      <span className="text-xs text-text-2">{formatListDate(sermon.preachedAt)}</span>
                    ) : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm font-medium text-text">{sermon.title}</p>
                  <p className="text-xs text-text-2">
                    {sermon.speaker ?? "Speaker not listed"}
                    {sermon.scriptureReference ? ` · ${sermon.scriptureReference}` : ""}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
