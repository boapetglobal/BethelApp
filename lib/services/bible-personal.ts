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

/** Map API.Bible search result to SearchHit */
function mapApiBibleSearchResult(row: {
  id: string;
  bookId: string;
  chapterId: string;
  reference: string;
  text: string;
}): SearchHit | null {
  // reference can be like "Genesis 1:1" or include ranges; id/chapterId are OSIS-like (e.g. "GEN.1.1")
  const id = row.id || row.chapterId || "";
  const m = id.match(/^([A-Z0-9]+)\.(\d+)(?:\.(\d+)(?:-[A-Z0-9]+\.\d+\.(\d+))?)?/i);
  if (!m || !m[1] || !m[2]) return null;

  const osis = m[1].toUpperCase();
  const chapter = Number(m[2]);
  const verse = m[3] ? Number(m[3]) : 1;
  const bookName = (row.reference || "").replace(/\s+\d.*$/, "") || osis;

  return {
    osis,
    bookName,
    chapter,
    verse,
    text: (row.text ?? "").replace(/\s+/g, " ").trim(),
  };
}

/** Search using API.Bible for proxied versions */
async function searchApiBible(
  versionCode: string,
  providerRef: string | null,
  query: string,
  limit: number,
): Promise<SearchHit[]> {
  const key = process.env.BIBLE_API_KEY;
  if (!key) return [];

  // Map version code to API.Bible bible ID (fallback when provider_ref is missing)
  const apiIdMap: Record<string, string> = {
    amp: "a81b73293d3080c9-01",
    msg: "6f11a7de016f942e-01",
    gnv: "61fd76eafa1577c2-02",
    gnt: "61fd76eafa1577c2-02",
  };

  const bibleId = providerRef || apiIdMap[versionCode];
  if (!bibleId) return [];

  const base = 'https://rest.api.bible/v1';
  const r = await fetch(`${base}/bibles/${bibleId}/search?query=${encodeURIComponent(
    query
  )}&limit=${limit}`, {
    headers: { 'api-key': key },
  });
  if (!r.ok) return [];

  const data = await r.json();
  const verses = (data?.data?.verses ?? data?.verses ?? []) as Array<{
    id: string;
    bookId: string;
    chapterId: string;
    reference: string;
    text: string;
  }>;

  const results: SearchHit[] = [];
  for (const verse of verses) {
    const mapped = mapApiBibleSearchResult(verse);
    if (mapped) results.push(mapped);
  }

  return results;
}

/** Search the Bible, using API.Bible for proxied versions and Supabase RPC for bundled ones. */
export async function searchBible(
  versionId: string,
  query: string,
  limit = 25,
): Promise<SearchHit[]> {
  if (query.trim().length < 2) return [];

  const supabase = await createClient();
  if (!supabase) return [];

  // Get version details to check storage mode
  const { data: version } = await supabase
    .from('bible_versions')
    .select('storage_mode, provider, code, provider_ref')
    .eq('id', versionId)
    .single();

  if (!version) return [];

  // Proxied version (API.Bible): use API.Bible search
  if (version.storage_mode === 'proxied' && version.provider === 'api_bible') {
    return searchApiBible(
      String(version.code ?? ""),
      (version.provider_ref as string | null) ?? null,
      query,
      limit,
    );
  }

  // Bundled version: use Supabase RPC (existing behavior)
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