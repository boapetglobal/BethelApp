import "server-only";

import { createClient } from "@/lib/supabase/server";

export type ChapterPersonal = {
  highlights: Set<number>;
  bookmarks: Set<number>;
  notes: Map<number, string>;
};

/** Owner-only marks for one chapter, fetched once per page render. */
export async function getChapterPersonal(
  versionId: string,
  bookId: string,
  chapter: number,
  userId: string | null,
): Promise<ChapterPersonal> {
  const empty: ChapterPersonal = { highlights: new Set(), bookmarks: new Set(), notes: new Map() };
  if (!userId) return empty;

  const supabase = await createClient();
  if (!supabase) return empty;

  const scope = {
    user_id: userId,
    version_id: versionId,
    book_id: bookId,
    chapter,
  };

  const [highlights, bookmarks, notes] = await Promise.all([
    supabase.from("bible_highlights").select("verse").match(scope),
    supabase.from("bible_bookmarks").select("verse").match(scope),
    supabase.from("bible_notes").select("verse, body").match(scope),
  ]);

  return {
    highlights: new Set((highlights.data ?? []).map((row) => Number(row.verse))),
    bookmarks: new Set((bookmarks.data ?? []).map((row) => Number(row.verse))),
    notes: new Map((notes.data ?? []).map((row) => [Number(row.verse), String(row.body)])),
  };
}

export type SearchHit = {
  osis: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
};

export async function searchBible(
  versionId: string,
  query: string,
  limit = 25,
): Promise<SearchHit[]> {
  if (query.trim().length < 2) return [];

  const supabase = await createClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("search_bible", {
    p_version: versionId,
    p_query: query,
    p_limit: limit,
  });

  if (error || !data) return [];

  return (data as Array<Record<string, unknown>>).map((row) => ({
    osis: String(row.osis_code),
    bookName: String(row.book_name),
    chapter: Number(row.chapter),
    verse: Number(row.verse),
    text: String(row.verse_text),
  }));
}
