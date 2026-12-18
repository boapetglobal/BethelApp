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
  // Parse reference like "JHN.3" or "GEN.1.1" to extract book, chapter, verse
  const refMatch = row.reference?.match(/^([A-Z]+)\.(\d+)(?:-(\d+))?$/i);
  if (!refMatch) return null;

  const bookCode = refMatch[1].toUpperCase();
  const chapterNum = Number(refMatch[2]);
  const verseNum = refMatch[3] ? Number(refMatch[3]) : chapterNum; // if range, use start

  // Map OSIS code from bookId (e.g., "jhn" or "gen")
  const osisMap: Record<string, string> = {
    'gen': 'gen', 'gnt': 'gen', 'amp': 'eng', 'msg': 'eng',
    'jhn': 'jhn', 'mat': 'mat', 'luk': 'luk', 'jos': 'jos',
    'jud': 'jud', 'rug': 'rug', 'rth': 'rth', 'psa': 'psa',
    'pro': 'pro', 'ecc': 'ecc', 'son': 'son', 'isa': 'isa',
    'jer': 'jer', 'lam': 'lam', 'ezk': 'ezk', 'dan': 'dan',
    'hos': 'hos', 'jol': 'jol', 'amo': 'amo', 'oba': 'oba',
    'jon': 'jon', 'mic': 'mic', 'nam': 'nam', 'hab': 'hab',
    'zep': 'zep', 'hag': 'hag', 'zec': 'zec', 'mal': 'mal',
    'mat': 'mat', 'mrk': 'mrk', 'luk': 'luk', 'jhn': 'jhn',
    'act': 'act', 'rom': 'rom', 'co1': 'co1', 'co2': 'co2',
    'gal': 'gal', 'eph': 'eph', 'php': 'php', 'col': 'col',
    'th1': 'th1', 'th2': 'th2', 'tim1': 'tim1', 'tim2': 'tim2',
    'tit': 'tit', 'phm': 'phm', 'heb': 'heb', 'jas': 'jas',
    'pet': 'pet', 'jude': 'jude', 'rev': 'rev',
  };

  const osis = osisMap[bookCode] || bookCode.toLowerCase();
  const bookNameMap: Record<string, string> = {
    'gen': 'Genesis', 'jhn': 'John', 'mat': 'Matthew', 'luk': 'Luke',
    'psa': 'Psalms', 'pro': 'Proverbs', 'ecc': 'Ecclesiastes',
    'son': 'Song of Solomon', 'isa': 'Isaiah', 'jer': 'Jeremiah',
    'rom': 'Romans', 'co1': '1 Corinthians', 'co2': '2 Corinthians',
    'gal': 'Galatians', 'eph': 'Ephesians', 'phi': 'Philippians',
    'col': 'Colossians', 'th1': '1 Thessalonians', 'th2': '2 Thessalonians',
    'tim1': '1 Timothy', 'tim2': '2 Timothy', 'tit': 'Titus',
    'phm': 'Philemon', 'heb': 'Hebrews', 'jam': 'James',
    'pet': '1 Peter', 'pet2': '2 Peter', 'jude': 'Jude', 'rev': 'Revelation',
  };

  const bookName = bookNameMap[bookCode] || bookCode;

  return {
    osis,
    bookName,
    chapter: chapterNum,
    verse: verseNum,
    text: row.text?.trim() || '',
  };
}

/** Search using API.Bible for proxied versions */
async function searchApiBible(versionCode: string, query: string, limit: number): Promise<SearchHit[]> {
  const key = process.env.BIBLE_API_KEY;
  if (!key) return [];

  // Map version code to API.Bible bible ID
  const apiIdMap: Record<string, string> = {
    'amp': 'a81b73293d3080c9-01',
    'msg': '6f11a7de016f942e-01',
    'gnv': '61fd76eafa1577c2-02',
  };

  const bibleId = apiIdMap[versionCode];
  if (!bibleId) return [];

  const base = 'https://rest.api.bible/v1';
  const r = await fetch(`${base}/bibles/${bibleId}/search?query=${encodeURIComponent(
    query
  )}&limit=${limit}`, {
    headers: { 'api-key': key },
  });
  if (!r.ok) return [];

  const data = await r.json();
  const results: SearchHit[] = [];

  for (const verse of data.verses ?? []) {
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
    .select('storage_mode, provider, code')
    .eq('id', versionId)
    .single();

  if (!version) return [];

  // Proxied version (API.Bible): use API.Bible search
  if (version.storage_mode === 'proxied' && version.provider === 'api_bible') {
    return searchApiBible(version.code ?? '', query, limit);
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