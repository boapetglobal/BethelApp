import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Sermon = {
  id: string;
  slug: string;
  title: string;
  speaker: string | null;
  preachedAt: string | null;
  categoryName: string | null;
  scriptureReference: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  audioUrl: string | null;
  durationSeconds: number | null;
  status: string;
  publishedAt: string | null;
};

type Row = Record<string, unknown>;

const SELECT = `
  id, slug, title, speaker, preached_at, scripture_reference, description, thumbnail_url,
  audio_url, audio_duration_seconds, status, published_at,
  sermon_categories ( name )
`;

function toSermon(row: Row): Sermon {
  const relation = row.sermon_categories as { name?: string } | Array<{ name?: string }> | null;
  const category = Array.isArray(relation) ? relation[0] : relation;

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    speaker: (row.speaker as string | null) ?? null,
    preachedAt: (row.preached_at as string | null) ?? null,
    categoryName: category?.name ?? null,
    scriptureReference: (row.scripture_reference as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    thumbnailUrl: (row.thumbnail_url as string | null) ?? null,
    audioUrl: (row.audio_url as string | null) ?? null,
    durationSeconds: (row.audio_duration_seconds as number | null) ?? null,
    status: String(row.status),
    publishedAt: (row.published_at as string | null) ?? null,
  };
}

export async function listSermons(options: { category?: string; query?: string } = {}) {
  const supabase = await createClient();
  if (!supabase) return [];

  let query = supabase
    .from("sermons")
    .select(SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(30);

  if (options.query?.trim()) {
    const term = options.query.trim().replace(/[%,]/g, " ").slice(0, 60);
    query = query.or(`title.ilike.%${term}%,speaker.ilike.%${term}%`);
  }

  if (options.category) {
    const { data: category } = await supabase
      .from("sermon_categories")
      .select("id")
      .eq("slug", options.category)
      .maybeSingle();
    if (category) query = query.eq("category_id", category.id);
  }

  const { data } = await query;
  return (data ?? []).map((row) => toSermon(row as Row));
}

export async function getSermon(slug: string): Promise<Sermon | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("sermons")
    .select(SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return data ? toSermon(data as Row) : null;
}

export async function getListeningProgress(
  sermonId: string,
  userId: string | null,
): Promise<number | null> {
  if (!userId) return null;
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("media_progress")
    .select("position_seconds")
    .eq("sermon_id", sermonId)
    .eq("user_id", userId)
    .maybeSingle();

  return data ? Number(data.position_seconds) : null;
}

export type ContinueListening = {
  slug: string;
  title: string;
  speaker: string | null;
  position: number;
};

/** The most recent sermon the listener has not finished. */
export async function getContinueListening(
  userId: string | null,
): Promise<ContinueListening | null> {
  if (!userId) return null;

  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("media_progress")
    .select("position_seconds, updated_at, sermons!inner ( slug, title, speaker, status )")
    .eq("user_id", userId)
    .gt("position_seconds", 30)
    .eq("sermons.status", "published")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data) return null;

  const relation = data.sermons as
    | { slug?: string; title?: string; speaker?: string | null }
    | Array<{ slug?: string; title?: string; speaker?: string | null }>
    | null;
  const sermon = Array.isArray(relation) ? relation[0] : relation;
  if (!sermon?.slug || !sermon.title) return null;

  return {
    slug: sermon.slug,
    title: sermon.title,
    speaker: sermon.speaker ?? null,
    position: Number(data.position_seconds),
  };
}

export async function listAdminSermons(): Promise<Sermon[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("sermons")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((row) => toSermon(row as Row));
}

export async function listSermonCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("sermon_categories")
    .select("id, name")
    .order("sort_order");
  return (data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
}
