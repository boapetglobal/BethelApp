/**
 * Imports a bundled Bible translation from a JSON source into Postgres.
 *
 * Source shape (thiagobodruk/bible JSON):
 *   [{ abbrev, name, chapters: [[verseText, ...], ...] }, ...] in canonical order
 *
 * Usage:
 *   $env:DATABASE_URL = "postgresql://…"
 *   node scripts/import-bible.mjs <code> <url> "<Display name>" <abbreviation> [attribution]
 *
 * The import is idempotent: re-running replaces that version's chapters/verses.
 * Every version is imported inside one transaction, so a failure leaves no
 * half-written translation.
 */
import { createHash } from "node:crypto";
import pg from "pg";

const [code, url, name, abbreviation, attribution] = process.argv.slice(2);
if (!code || !url || !name || !abbreviation) {
  console.error('usage: node scripts/import-bible.mjs <code> <url> "<name>" <abbr> [attribution]');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const OSIS = [
  "GEN","EXO","LEV","NUM","DEU","JOS","JDG","RUT","1SA","2SA","1KI","2KI","1CH","2CH",
  "EZR","NEH","EST","JOB","PSA","PRO","ECC","SNG","ISA","JER","LAM","EZK","DAN","HOS",
  "JOL","AMO","OBA","JON","MIC","NAM","HAB","ZEP","HAG","ZEC","MAL",
  "MAT","MRK","LUK","JHN","ACT","ROM","1CO","2CO","GAL","EPH","PHP","COL","1TH","2TH",
  "1TI","2TI","TIT","PHM","HEB","JAS","1PE","2PE","1JN","2JN","3JN","JUD","REV",
];

const response = await fetch(url);
if (!response.ok) {
  console.error(`download failed: ${response.status}`);
  process.exit(1);
}
const raw = Buffer.from(await response.arrayBuffer());
const books = JSON.parse(raw.toString("utf8"));
const checksum = createHash("sha256").update(raw).digest("hex").slice(0, 32);

if (!Array.isArray(books) || books.length !== 66) {
  console.error(`expected 66 books, got ${Array.isArray(books) ? books.length : "non-array"}`);
  process.exit(1);
}

let verseTotal = 0;
for (const book of books) {
  for (const chapter of book.chapters) verseTotal += chapter.length;
}
console.log(`downloaded ${books.length} books, ${verseTotal} verses, checksum ${checksum}`);

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 300_000,
});
await client.connect();

try {
  await client.query("begin");

  const version = await client.query(
    `insert into public.bible_versions
       (code, abbreviation, name, language_code, storage_mode, provider, copyright,
        license_type, attribution_html, allow_offline, allow_search, allow_copy,
        allow_download, is_default, is_active, sort_order, verse_count, checksum, imported_at)
     values ($1,$2,$3,'en','bundled','direct',$4,'public-domain',$5,true,true,true,true,
             not exists (select 1 from public.bible_versions where is_default),
             true, 10, $6, $7, now())
     on conflict (code) do update set
       abbreviation = excluded.abbreviation,
       name = excluded.name,
       copyright = excluded.copyright,
       attribution_html = excluded.attribution_html,
       verse_count = excluded.verse_count,
       checksum = excluded.checksum,
       imported_at = now(),
       is_active = true
     returning id`,
    [code, abbreviation, name, attribution ?? null, attribution ?? null, verseTotal, checksum],
  );
  const versionId = version.rows[0].id;

  await client.query(
    "delete from public.bible_chapters where version_id = $1",
    [versionId],
  );

  // Canonical books (shared across versions).
  const bookIds = new Map();
  for (let index = 0; index < books.length; index += 1) {
    const book = books[index];
    const osis = OSIS[index];
    const testament = index < 39 ? "ot" : "nt";
    const inserted = await client.query(
      `insert into public.bible_books (osis_code, name, testament, canonical_order, chapter_count)
       values ($1,$2,$3,$4,$5)
       on conflict (osis_code) do update set
         name = excluded.name,
         chapter_count = excluded.chapter_count
       returning id`,
      [osis, book.name, testament, index + 1, book.chapters.length],
    );
    bookIds.set(osis, inserted.rows[0].id);
  }

  // Chapters: one multi-row insert per 200 chapters, keeping a key → id map.
  const chapterKeys = [];
  const chapterValues = [];
  for (let index = 0; index < books.length; index += 1) {
    const osis = OSIS[index];
    books[index].chapters.forEach((verses, chapterIndex) => {
      chapterKeys.push({ osis, number: chapterIndex + 1, verses });
      chapterValues.push([bookIds.get(osis), chapterIndex + 1, verses.length]);
    });
  }

  const chapterIds = new Map();
  for (let offset = 0; offset < chapterValues.length; offset += 200) {
    const slice = chapterValues.slice(offset, offset + 200);
    const params = [];
    const rows = slice.map((row, index) => {
      const base = index * 4;
      params.push(versionId, row[0], row[1], row[2]);
      return `($${base + 1},$${base + 2},$${base + 3},$${base + 4})`;
    });
    const inserted = await client.query(
      `insert into public.bible_chapters (version_id, book_id, number, verse_count)
       values ${rows.join(",")}
       returning id, book_id, number`,
      params,
    );
    for (const row of inserted.rows) {
      chapterIds.set(`${row.book_id}:${row.number}`, row.id);
    }
  }
  console.log(`chapters inserted: ${chapterIds.size}`);

  // Verses: batch 400 rows per statement.
  let verseRows = [];
  let written = 0;
  const flush = async () => {
    if (verseRows.length === 0) return;
    const params = [];
    const values = verseRows.map((row, index) => {
      const base = index * 3;
      params.push(row[0], row[1], row[2]);
      return `($${base + 1},$${base + 2},$${base + 3})`;
    });
    await client.query(
      `insert into public.bible_verses (chapter_id, number, text) values ${values.join(",")}`,
      params,
    );
    written += verseRows.length;
    verseRows = [];
  };

  for (const entry of chapterKeys) {
    const chapterId = chapterIds.get(`${bookIds.get(entry.osis)}:${entry.number}`);
    if (!chapterId) throw new Error(`missing chapter id for ${entry.osis} ${entry.number}`);
    entry.verses.forEach((text, index) => {
      verseRows.push([chapterId, index + 1, String(text).trim()]);
    });
    if (verseRows.length >= 400) await flush();
  }
  await flush();

  await client.query("commit");
  console.log(`imported ${code}: ${written} verses across ${chapterIds.size} chapters`);
} catch (error) {
  await client.query("rollback");
  console.error("import failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
