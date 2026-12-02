import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Hymn = {
  id: string;
  slug: string;
  number: number | null;
  title: string;
  author: string | null;
  language: string;
  categoryName: string | null;
  lyrics: string;
  scriptureReference: string | null;
  copyrightNote: string | null;
  status: string;
};

type Row = Record<string, unknown>;

const SELECT = `id, slug, number, title, author, language, lyrics, scripture_reference, copyright_note, status,
  hymn_categories ( name )`;

function toHymn(row: Row): Hymn {
  const relation = row.hymn_categories as { name?: string } | Array<{ name?: string }> | null;
  const category = Array.isArray(relation) ? relation[0] : relation;
  return {
    id: String(row.id),
    slug: String(row.slug),
    number: row.number === null || row.number === undefined ? null : Number(row.number),
    title: String(row.title),
    author: (row.author as string | null) ?? null,
    language: String(row.language ?? "en"),
    categoryName: category?.name ?? null,
    lyrics: String(row.lyrics),
    scriptureReference: (row.scripture_reference as string | null) ?? null,
    copyrightNote: (row.copyright_note as string | null) ?? null,
    status: String(row.status),
  };
}

export async function listHymns(query?: string, language?: "en" | "yo"): Promise<Hymn[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  let request = supabase
    .from("hymns")
    .select(SELECT)
    .eq("status", "published")
    .order("number", { ascending: true, nullsFirst: false })
    .order("title", { ascending: true })
    .limit(200);

  if (language) request = request.eq("language", language);

  if (query?.trim()) {
    const term = query.trim().replace(/[%,]/g, " ").slice(0, 60);
    const number = /^\d{1,3}$/.test(term) ? `,number.eq.${Number(term)}` : "";
    request = request.or(
      `title.ilike.%${term}%,lyrics.ilike.%${term}%,author.ilike.%${term}%${number}`,
    );
  }

  const { data } = await request;
  return (data ?? []).map((row) => toHymn(row as Row));
}

export async function getHymn(slug: string): Promise<Hymn | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("hymns")
    .select(SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return data ? toHymn(data as Row) : null;
}

export async function listAdminHymns(): Promise<Hymn[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("hymns")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((row) => toHymn(row as Row));
}

export async function listHymnCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.from("hymn_categories").select("id, name").order("sort_order");
  return (data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
}
