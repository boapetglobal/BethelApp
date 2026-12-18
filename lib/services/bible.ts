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
  // Proxied version fields
  storageMode: 'bundled' | 'proxied';
  provider: 'direct' | 'api_bible' | 'ebible' | 'dbp' | 'publisher';
  providerRef: string | null;  // external translation id from the provider
  // Licence behaviour flags
  allowOffline: boolean;
  allowSearch: boolean;
  allowCopy: boolean;
  allowDownload: boolean;
  isPremium: boolean;
  maxCacheHours: number;
};

export type BibleBook = {
  id: string;
  osis: string;
  name: string;
  testament: "ot" | "nt";
  order: number;
  chapterCount: number;
};

export type Verse = {
  number: number;       // start verse number (used for highlights/notes/bookmarks)
  endNumber?: number;   // for combined ranges like 1-2
  label?: string;       // display label, e.g. "1-2"
  text: string;
};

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
    // Proxied version fields
    storageMode: row.storage_mode as 'bundled' | 'proxied',
    provider: row.provider as 'direct' | 'api_bible' | 'ebible' | 'dbp' | 'publisher',
    providerRef: row.provider_ref as string | null,
    // Licence behaviour flags
    allowOffline: row.allow_offline === true,
    allowSearch: row.allow_search === true,
    allowCopy: row.allow_copy !== false,
    allowDownload: row.allow_download !== false,
    isPremium: row.is_premium === true,
    maxCacheHours: Number(row.max_cache_hours) || 0,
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

// Mapping of version codes to API.Bible Bible IDs (fallback if provider_ref is missing)
const apiBibleIds: Record<string, string> = {
  amp: 'a81b73293d3080c9-01',   // Amplified Bible
  msg: '6f11a7de016f942e-01',    // The Message
  gnv: '61fd76eafa1577c2-02',   // Good News Translation (66 books)
  gnt: '61fd76eafa1577c2-02',   // Good News Translation (66 books)
  gnd: '61fd76eafa1577c2-01',   // Good News Translation (US, 81 books)
};

export async function listVersions(): Promise<BibleVersion[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("bible_versions")
    .select("id, code, abbreviation, name, attribution_html, allow_copy, is_default, storage_mode, provider, provider_ref, allow_offline, allow_search, allow_download, is_premium, max_cache_hours")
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

/** Get chapter content from API.Bible for proxied versions */
async function getApiBibleChapter(bibleId: string, chapterRef: string): Promise<any> {
  const key = process.env.BIBLE_API_KEY;
  if (!key) throw new Error('BIBLE_API_KEY not configured');

  const base = 'https://rest.api.bible/v1';
  const r = await fetch(`${base}/bibles/${bibleId}/chapters/${chapterRef}?content-type=json&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true`, {
    headers: { 'api-key': key },
  });
  if (!r.ok) {
    const txt = await r.text();
    throw new Error(`${r.status} ${txt}`);
  }
  return r.json();
}

/** Parse API.Bible chapter content into verses, fixing whitespace and combined verses */
function parseApiBibleVerses(content: unknown): Verse[] {
  if (!content || !Array.isArray(content)) return [];

  const entries: Array<{ start: number; end: number; parts: string[] }> = [];
  let current: { start: number; end: number; parts: string[] } | null = null;

  const parseVerseRange = (num: unknown, sid: unknown): { start: number; end: number } | null => {
    const raw = String(num ?? sid ?? "");
    const range = raw.match(/(\d+)\s*[-–—]\s*(\d+)/);
    if (range) return { start: Number(range[1]), end: Number(range[2]) };
    const single = raw.match(/(\d+)/);
    if (single) return { start: Number(single[1]), end: Number(single[1]) };
    return null;
  };

  const append = (text: string) => {
    if (!current) return;
    // normalize whitespace but preserve a single space at boundary
    const clean = text.replace(/\s+/g, " ");
    if (!clean) return;
    current.parts.push(clean);
  };

  const walk = (node: any): void => {
    if (!node) return;
    if (node.type === "text") {
      append(String(node.text ?? ""));
      return;
    }
    if (node.type === "tag") {
      const name = node.name as string;
      // Skip non-scripture content
      if (name === "title" || name === "note" || name === "footnote" || name === "x" || name === "crossReference" || name === "head") {
        return;
      }
      if (name === "verse") {
        const range = parseVerseRange(node.attrs?.number, node.attrs?.sid);
        if (range) {
          current = { start: range.start, end: range.end, parts: [] };
          entries.push(current);
        }
        return;
      }
      // For paragraph/poetry/line breaks, add a space before children to avoid word-joins across nodes
      const isBlock = name === "para" || name === "q" || name === "q1" || name === "q2" || name === "q3" || name === "m" || name === "p" || name === "b" || name === "li";
      if (isBlock && current && current.parts.length > 0) {
        current.parts.push(" ");
      }
      for (const item of node.items ?? []) walk(item);
      return;
    }
    if (Array.isArray(node.content)) {
      for (const item of node.content) walk(item);
    }
  };

  for (const node of content as any[]) walk(node);

  return entries
    .map((e) => {
      const text = e.parts.join("").replace(/\s+/g, " ").trim();
      return {
        number: e.start,
        endNumber: e.end !== e.start ? e.end : undefined,
        label: e.end !== e.start ? `${e.start}-${e.end}` : undefined,
        text,
      };
    })
    .filter((v) => v.text.length > 0);
}

export async function getChapter(
  versionId: string,
  bookId: string,
  chapter: number,
): Promise<ChapterView | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  // Check the version's storage mode to determine where to fetch from
  const { data: version } = await supabase
    .from('bible_versions')
    .select('code, storage_mode, provider, provider_ref, attribution_html')
    .eq('id', versionId)
    .single();

  if (!version) return null;

  // Bundled version: fetch from local database
  if (version.storage_mode === 'bundled') {
    const { data } = await supabase
      .from('bible_chapters')
      .select('number, verse_count, bible_verses (number, text)')
      .eq('version_id', versionId)
      .eq('book_id', bookId)
      .eq('number', chapter)
      .maybeSingle();

    if (!data) return null;

    const rows = (data.bible_verses ?? []) as Array<{ number: number; text: string }>;
    const verses = rows
      .map((row) => ({ number: Number(row.number), text: String(row.text) }))
      .sort((a, b) => a.number - b.number);

    return { chapter: Number(data.number), verses, verseCount: Number(data.verse_count) };
  }

  // Proxied version: fetch from API.Bible
  if (version.storage_mode === 'proxied' && version.provider === 'api_bible') {
    const versionCode = String(version.code || '');
    const bibleId = (version.provider_ref as string) || apiBibleIds[versionCode];
    if (!bibleId) {
      console.error(`No API.Bible ID mapped for version code: ${versionCode}`);
      return null;
    }

    const chapterRef = `${bookId.toUpperCase()}.${chapter}`;
    try {
      const apiData = await getApiBibleChapter(bibleId, chapterRef);
      const verses = parseApiBibleVerses(apiData.data?.content ?? []);

      return {
        chapter,
        verses,
        verseCount: Number(apiData.data?.verseCount ?? verses.length),
      };
    } catch (error) {
      console.error(`API.Bible chapter fetch error for ${versionCode} chapter ${chapterRef}:`, error);
      return null;
    }
  }

  // Fallback for other providers - try Supabase
  const { data } = await supabase
    .from('bible_chapters')
    .select('number, verse_count, bible_verses (number, text)')
    .eq('version_id', versionId)
    .eq('book_id', bookId)
    .eq('number', chapter)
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