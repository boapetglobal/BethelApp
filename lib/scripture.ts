export type ParsedScriptureReference = {
  book: string;
  chapter: number;
  startVerse: number | null;
  endVerse: number | null;
};

/**
 * Normalises a book name so "Psalm", "PSALM.", "ps" and "Psalms" can all be
 * compared against the names/OSIS codes stored in `bible_books`.
 */
export function normalizeBookName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/^(1st|first)\s+/, "1 ")
    .replace(/^(2nd|second)\s+/, "2 ")
    .replace(/^(3rd|third)\s+/, "3 ")
    .replace(/^(i{1,3})\s+/, (_, roman: string) => `${roman.length} `)
    .replace(/\s+/g, " ")
    .trim();
}

/** Target translation written as a trailing hint, e.g. "John 3:16 (KJV)". */
export function extractVersionHint(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /\(([^()]{1,24})\)\s*$/.exec(value.trim());
  return match?.[1]?.trim() || null;
}

const REFERENCE_PATTERN =
  /^\s*((?:[1-3]\s*)?[A-Za-z][A-Za-z.'\-\s]*?)\s+(\d{1,3})(?:\s*:\s*(\d{1,3})(?:\s*(?:-|–|—|to)\s*(\d{1,3}))?)?\s*$/i;

/**
 * Parses references written the way ministers usually type them:
 * "Psalm 30:5", "John 3:16-17", "1 Corinthians 13:4–8", "Romans 8".
 */
export function parseScriptureReference(
  value: string | null | undefined,
): ParsedScriptureReference | null {
  if (!value) return null;

  // Ignore a trailing translation hint such as "(KJV)" when parsing.
  const cleaned = value.trim().replace(/\s*\([^()]*\)\s*$/, "").trim();
  const match = REFERENCE_PATTERN.exec(cleaned);
  if (!match) return null;

  const book = normalizeBookName(match[1] ?? "");
  const chapter = Number(match[2]);
  const startVerse = match[3] ? Number(match[3]) : null;
  const endVerse = match[4] ? Number(match[4]) : null;

  if (!book || !Number.isInteger(chapter) || chapter < 1 || chapter > 150) return null;
  if (startVerse !== null && (startVerse < 1 || startVerse > 200)) return null;
  if (endVerse !== null && (endVerse < 1 || endVerse > 200)) return null;

  return {
    book,
    chapter,
    startVerse,
    endVerse: startVerse !== null && endVerse !== null && endVerse < startVerse
      ? startVerse
      : endVerse,
  };
}
