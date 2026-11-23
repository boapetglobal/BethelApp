import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AudioPlayer } from "@/components/media/audio-player";
import { getCurrentUser } from "@/lib/auth/session";
import { getListeningProgress, getSermon } from "@/lib/services/sermons";
import { formatLongDate } from "@/lib/utils";

export const revalidate = 300;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const sermon = await getSermon(slug);
  if (!sermon) return { title: "Sermon" };
  return {
    title: sermon.title,
    description: sermon.description ?? `${sermon.title}${sermon.speaker ? ` — ${sermon.speaker}` : ""}`,
  };
}

export default async function SermonPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Promise<{ t?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const sermon = await getSermon(slug);
  if (!sermon) notFound();

  const user = await getCurrentUser();
  const position = await getListeningProgress(sermon.id, user?.id ?? null);
  const requested = Number(query.t);
  const startAt = Number.isFinite(requested) && requested > 0 ? requested : (position ?? 0);

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/media" className="font-medium text-royal hover:underline">
          Media
        </Link>
      </nav>

      <header className="space-y-2">
        {sermon.categoryName ? (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
            {sermon.categoryName}
          </p>
        ) : null}
        <h1 className="font-display text-3xl leading-tight tracking-tight text-text">{sermon.title}</h1>
        <p className="text-sm text-text-2">
          {sermon.speaker ? sermon.speaker : "Speaker not listed"}
          {sermon.preachedAt ? ` · ${formatLongDate(sermon.preachedAt)}` : ""}
          {sermon.scriptureReference ? ` · ${sermon.scriptureReference}` : ""}
        </p>
      </header>

      {sermon.audioUrl ? (
        <AudioPlayer
          sermonId={sermon.id}
          src={sermon.audioUrl}
          title={sermon.title}
          initialPosition={startAt}
          signedIn={Boolean(user)}
        />
      ) : (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4 text-sm text-text-2">
          No audio has been attached to this sermon yet.
        </p>
      )}

      {sermon.description ? (
        <div className="measure-reading whitespace-pre-line text-[0.98rem] leading-relaxed text-text">
          {sermon.description}
        </div>
      ) : null}

      <p className="border-t border-border pt-4 text-xs text-text-2">
        Audio is served from external storage. Downloads are a premium feature in Phase 8.
      </p>
    </article>
  );
}
