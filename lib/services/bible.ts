import "server-only";

import { createClient } from "@/lib/supabase/server";

export type BibleVersion = {
  id: string;
  code: string;
  abbreviation: string;
  name: string;
  attributionHtml: string | null;
  allowCopy: boolean;
  isDefault: boolean;
};

export type BibleBook = {
  id: string;
  osis: string;
  name: string;
  testament: "ot" | "nt";
  order: number;
  chapterCount: number;
};

export type Verse = { number: number; text: string };

type VersionRow = Record<string, unknown>;
type BookRow = Record<string, unknown>;

function toVersion(row: VersionRow): BibleVersion {
  return {
    id: String(row.id),
    code: String(row.code),
    abbreviation: String(row.abbreviation),
    name: String(row.name),
    attributionHtml: (row.attribution_html as string | null) ?? null,
    allowCopy: row.allow_copy !== false,
    isDefault: row.is_default === true,
  };
}

function toBook(row: BookRow): BibleBook {
  return {
    id: String(row.id),
    osis: String(row.osis_code),
    name: String(row.name),
    testament: row.testament as "ot" | "nt",
    order: Number(row.canonical_order),
    chapterCount: Number(row.chapter_count),
  };
}

export async function listVersions(): Promise<BibleVersion[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("bible_versions")
    .select("id, code, abbreviation, name, attribution_html, allow_copy, is_default")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => toVersion(row as VersionRow));
}

export async function listBooks(): Promise<BibleBook[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("bible_books")
    .select("id, osis_code, name, testament, canonical_order, chapter_count")
    .order("canonical_order", { ascending: true });

  return (data ?? []).map((row) => toBook(row as BookRow));
}

export async function getBook(osis: string): Promise<BibleBook | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  // Accept an OSIS code ("jhn") or a book name ("john"). Never interpolate an
  // unvalidated string into a PostgREST filter.
  const clean = osis.trim().slice(0, 40);
  if (!/^[a-zA-Z0-9 ]+$/.test(clean)) return null;

  const { data } = await supabase
    .from("bible_books")
    .select("id, osis_code, name, testament, canonical_order, chapter_count")
    .or(`osis_code.eq.${clean.toUpperCase()},name.ilike.${clean}`)
    .maybeSingle();

  return data ? toBook(data as BookRow) : null;
}

export type ChapterView = {
  chapter: number;
  verses: Verse[];
  verseCount: number;
};

export async function getChapter(
  versionId: string,
  bookId: string,
  chapter: number,
): Promise<ChapterView | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("bible_chapters")
    .select("number, verse_count, bible_verses (number, text)")
    .eq("version_id", versionId)
    .eq("book_id", bookId)
    .eq("number", chapter)
    .maybeSingle();

  if (!data) return null;

  const rows = (data.bible_verses ?? []) as Array<{ number: number; text: string }>;
  const verses = rows
    .map((row) => ({ number: Number(row.number), text: String(row.text) }))
    .sort((a, b) => a.number - b.number);

  return { chapter: Number(data.number), verses, verseCount: Number(data.verse_count) };
}

/** Picks the requested version, else the default, else the first active one. */
export function pickVersion(versions: BibleVersion[], code?: string): BibleVersion | null {
  if (versions.length === 0) return null;
  return (
    versions.find((version) => version.code === code) ??
    versions.find((version) => version.isDefault) ??
    versions[0] ??
    null
  );
}
