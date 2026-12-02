/**
 * Parses the Christ Apostolic Church hymn book sample .doc extracts into JSON.
 *
 * The .doc files are read with scripts/../doc_extract (see the temp helper) into
 * plain text; this script only deals with the text layout. It removes print
 * artefacts (verse numbers, musical dynamics such as "mf" and "cr") and keeps
 * stanza line breaks so the reader can render them with white-space: pre-line.
 *
 * Usage: node scripts/parse-cac-hymns.mjs <english.txt> <yoruba.txt> <out.json>
 */
import { readFileSync, writeFileSync } from "node:fs";

const [, , englishPath, yorubaPath, outPath] = process.argv;
if (!englishPath || !yorubaPath || !outPath) {
  console.error("usage: node scripts/parse-cac-hymns.mjs <en.txt> <yo.txt> <out.json>");
  process.exit(1);
}

function normaliseLine(line) {
  return line
    .replace(/\u00a0/g, " ")
    .replace(/\u200b/g, "")
    .replace(/[ \t]+/g, " ")
    .trimEnd();
}

const BOOKS = {
  ps: "Psalm",
  psalm: "Psalm",
  psalms: "Psalm",
  od: "Psalm",
  gen: "Genesis",
  mal: "Malachi",
  rom: "Romans",
  owe: "Proverbs",
};

/** Pulls a trailing scripture reference out of a line. */
function splitReference(line) {
  const match = line.match(
    /\s*(?:[-–—]\s*)?\b(Ps\.?|Psalm|Psalms|OD\.?|Gen\.?|Mal\.?|Rom\.?|Owe)\s*((?:\d[\d\s:.,;-]*\d)|(?:\d))\s*$/i,
  );
  if (!match) return { text: line.trim(), reference: null };

  const bookKey = match[1].toLowerCase().replace(/\.$/, "");
  const book = BOOKS[bookKey];
  if (!book) return { text: line.trim(), reference: null };

  let digits = match[2].replace(/\s+/g, "");
  return {
    text: line.slice(0, match.index).replace(/[\s,;:–—-]+$/, "").trim(),
    reference: `${book} ${digits}`,
  };
}

function cleanTitle(value) {
  return value
    .replace(/\s+/g, " ")
    .replace(/[\s,;:.!?–—-]+$/, "")
    .trim()
    .slice(0, 200);
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

function pushStanza(stanzas, lines) {
  const cleaned = lines.map((line) => line.trim()).filter(Boolean);
  if (cleaned.length) stanzas.push(cleaned.join("\n"));
}

/* ------------------------------------------------------------------ English */

function parseEnglish(raw) {
  const lines = raw.split(/\r?\n/).map(normaliseLine);
  const starts = [];
  lines.forEach((line, index) => {
    const match = line.match(/^\s*Hymn\s+(\d+)\s*:?\s*$/i);
    if (match) starts.push({ index, number: Number(match[1]) });
  });

  const hymns = [];
  starts.forEach((start, position) => {
    const end = position + 1 < starts.length ? starts[position + 1].index : lines.length;
    const block = lines.slice(start.index + 1, end);
    while (block.length && !block[0].trim()) block.shift();
    while (block.length && !block[block.length - 1].trim()) block.pop();
    if (!block.length) return;

    let title;
    let reference = null;
    let body = block;

    const first = splitReference(block[0]);
    if (first.reference) {
      title = first.text;
      reference = first.reference;
      body = block.slice(1);
    } else if (block[1] && /^\s*(?:Ps|OD|Gen|Mal|Rom|Owe)\.?\s*\d/i.test(block[1])) {
      const second = splitReference(block[1]);
      title = block[0];
      reference = second.reference;
      body = block.slice(2);
    } else if (block[1]) {
      const normalise = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      if (normalise(block[0]) === normalise(block[1])) {
        title = block[0];
        body = block.slice(1);
      }
    }

    const stanzas = [];
    let current = [];
    for (const line of body) {
      if (!line.trim()) {
        pushStanza(stanzas, current);
        current = [];
        continue;
      }
      current.push(line);
    }
    pushStanza(stanzas, current);

    const lyrics = stanzas.join("\n\n").trim();
    if (!title) title = stanzas[0]?.split("\n")[0] ?? `Hymn ${start.number}`;
    title = cleanTitle(title);
    if (lyrics.length < 10 || !title) return;

    hymns.push({
      language: "en",
      number: start.number,
      title,
      scriptureReference: reference,
      lyrics,
      slug: `en-${start.number}-${slugify(title)}`,
    });
  });

  return hymns;
}

/* ------------------------------------------------------------------- Yoruba */

const DYNAMICS = /^(ff|mf|mp|fp|cr|pp|f|p|m)(?=[A-Z‘’'À-ỹ])/;

function cleanYorubaLyricLine(line) {
  let value = line.trim();
  value = value.replace(/^\d{1,2}/, "").replace(/^[\s.]+/, "");
  value = value.replace(DYNAMICS, "");
  value = value.replace(/^[\s.]+/, "");
  return value.replace(/\s+/g, " ").trim();
}

function isYorubaVerseStart(line) {
  return /^\d{1,2}[\s.]*(?:ff|mf|mp|fp|cr|pp|f|p|m)?[\s.]*[A-Z‘’'À-ỹ]/.test(line);
}

function meterLine(line, expected) {
  const prefix = String(expected);
  if (!line.startsWith(prefix)) return null;
  let rest = line.slice(prefix.length).replace(/^[\s.]+/, "").trim();
  if (!rest) return null;
  rest = rest.replace(/\s*&\s*Ref$/i, "").trim();
  if (!rest || rest.length > 30) return null;
  if (!/^[A-Z0-9.&\s]+$/.test(rest)) return null;
  if (!/[A-Z0-9]/.test(rest)) return null;
  return rest;
}

function parseYoruba(raw) {
  const lines = raw.split(/\r?\n/).map(normaliseLine);
  const marks = [];
  let expected = 1;
  let section = null;

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    if (/^ORIN\s+/i.test(trimmed)) {
      section = trimmed;
      return;
    }

    const meter = meterLine(trimmed, expected);
    if (meter) {
      marks.push({ index, number: expected, meter, section });
      expected += 1;
    }
  });

  const hymns = [];
  marks.forEach((mark, position) => {
    const end = position + 1 < marks.length ? marks[position + 1].index : lines.length;
    const block = lines.slice(mark.index + 1, end);

    const firstVerseIndex = block.findIndex((line) => isYorubaVerseStart(line.trim()));
    if (firstVerseIndex < 1) return;

    const headerLines = block
      .slice(0, firstVerseIndex)
      .map((line) => line.trim())
      .filter(Boolean);
    if (!headerLines.length) return;

    const joinedHeader = headerLines.join(" ");
    const header = splitReference(joinedHeader);
    const title = cleanTitle(header.text);
    if (!title) return;

    const stanzas = [];
    let current = [];
    for (const rawLine of block.slice(firstVerseIndex)) {
      const trimmed = rawLine.trim();
      if (/^Order for Full Version/i.test(trimmed)) break;
      if (/^ORIN\s+/i.test(trimmed)) continue;
      if (!trimmed) {
        pushStanza(stanzas, current);
        current = [];
        continue;
      }
      if (/^(amin|a\.?min\.?)$/i.test(trimmed)) {
        pushStanza(stanzas, current);
        current = [];
        pushStanza(stanzas, ["Amen"]);
        continue;
      }
      if (isYorubaVerseStart(trimmed)) {
        pushStanza(stanzas, current);
        current = [cleanYorubaLyricLine(trimmed)];
        continue;
      }
      current.push(cleanYorubaLyricLine(trimmed));
    }
    pushStanza(stanzas, current);

    const lyrics = stanzas.join("\n\n").trim();
    if (lyrics.length < 10) return;

    hymns.push({
      language: "yo",
      number: mark.number,
      title,
      scriptureReference: header.reference,
      section: mark.section,
      lyrics,
      slug: `yo-${mark.number}-${slugify(title)}`,
    });
  });

  return hymns;
}

const english = parseEnglish(readFileSync(englishPath, "utf8"));
const yoruba = parseYoruba(readFileSync(yorubaPath, "utf8"));

const all = [...english, ...yoruba];
const slugs = new Set();
for (const hymn of all) {
  if (slugs.has(hymn.slug)) throw new Error(`duplicate slug ${hymn.slug}`);
  slugs.add(hymn.slug);
}

writeFileSync(outPath, JSON.stringify(all, null, 2) + "\n", "utf8");
console.log(`parsed ${english.length} English + ${yoruba.length} Yoruba = ${all.length}`);
