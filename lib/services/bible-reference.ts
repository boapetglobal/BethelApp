import "server-only";

import {
  getChapter,
  listBooks,
  listVersions,
  pickVersion,
  type BibleBook,
  type BibleVersion,
} from "@/lib/services/bible";
import {
  extractVersionHint,
  normalizeBookName,
  parseScriptureReference,
} from "@/lib/scripture";

export type PassageVerse = { chapter: number; number: number; text: string };

export type ScripturePassage = {
  reference: string;
  chapter: number;
  versionCode: string;
  versionAbbreviation: string;
  verses: PassageVerse[];
  href: string;
  allowCopy: boolean;
};

/** Common shorthand that is not a prefix of the book's stored name/OSIS code. */
const BOOK_ALIASES: Record<string, string> = {
  jn: "john",
  joh: "john",
  mt: "matthew",
  mat: "matthew",
  mk: "mark",
  mar: "mark",
  lk: "luke",
  luk: "luke",
  ac: "acts",
  ro: "romans",
  co: "corinthians",
  php: "philippians",
  phm: "philemon",
  jam: "james",
  jas: "james",
  jd: "jude",
  rv: "revelation",
  rev: "revelation",
};

function resolveBook(books: BibleBook[], key: string): BibleBook | null {
  const wanted = BOOK_ALIASES[key] ?? key;

  const namesOf = (book: BibleBook) => [
    normalizeBookName(book.name),
    normalizeBookName(book.osis),
  ];

  const exact = books.find((book) => namesOf(book).includes(wanted));
  if (exact) return exact;

  // "ps" → "psalms", "gen" → "genesis", "song" → "song of solomon".
  const prefixed = books.find((book) =>
    namesOf(book).some((name) => name.startsWith(wanted)),
  );
  if (prefixed) return prefixed;

  // "1 cor" should still find "1 Corinthians".
  return (
    books.find((book) => wanted.startsWith(normalizeBookName(book.name))) ?? null
  );
}

function resolveVersionHint(
  versions: BibleVersion[],
  hint: string | null,
): BibleVersion | null {
  if (!hint) return null;
  const wanted = hint.trim().toLowerCase();
  return (
    versions.find(
      (version) =>
        version.code.toLowerCase() === wanted ||
        version.abbreviation.toLowerCase() === wanted ||
        version.name.toLowerCase() === wanted,
    ) ?? null
  );
}

/**
 * Pulls the full verse text for a reference such as "Psalm 30:5" from the
 * Text Bible stored in Supabase. Returns null when the reference cannot be
 * resolved so callers can fall back to any manually stored scripture text.
 */
export async function getScripturePassage(
  reference: string | null | undefined,
  options: { versionCode?: string; maxVerses?: number } = {},
): Promise<ScripturePassage | null> {
  const parsed = parseScriptureReference(reference);
  if (!parsed) return null;

  const [books, versions] = await Promise.all([listBooks(), listVersions()]);
  if (books.length === 0 || versions.length === 0) return null;

  const book = resolveBook(books, parsed.book);
  if (!book) return null;

  const version = options.versionCode
    ? pickVersion(versions, options.versionCode)
    : resolveVersionHint(versions, extractVersionHint(reference)) ??
      pickVersion(versions, undefined);
  if (!version) return null;

  const chapter = Math.min(parsed.chapter, book.chapterCount);
  const view = await getChapter(version.id, book.id, chapter);
  if (!view || view.verses.length === 0) return null;

  let verses: PassageVerse[] = view.verses.map((verse) => ({
    chapter,
    number: verse.number,
    text: verse.text,
  }));

  if (parsed.startVerse !== null) {
    const end = parsed.endVerse ?? parsed.startVerse;
    verses = verses.filter((verse) => verse.number >= parsed.startVerse! && verse.number <= end);
  }

  if (verses.length === 0) return null;
  if (options.maxVerses && verses.length > options.maxVerses) {
    verses = verses.slice(0, options.maxVerses);
  }

  const first = verses[0]!.number;
  const osis = book.osis.toLowerCase();

  return {
    reference: reference!.trim(),
    chapter,
    versionCode: version.code,
    versionAbbreviation: version.abbreviation,
    verses,
    href: `/bible/${osis}/${chapter}?v=${version.code}#v${first}`,
    allowCopy: version.allowCopy,
  };
}
