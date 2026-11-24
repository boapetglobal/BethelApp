/**
 * Generic eBible HTML importer.
 * Env: DATABASE_URL, BIBLE_CODE, BIBLE_DIR, BIBLE_NAME, BIBLE_ABBR, BIBLE_LANG,
 *      BIBLE_HOLDER, BIBLE_LICENCE, BIBLE_LICENCE_URL, BIBLE_ATTRIBUTION, BIBLE_SORT
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const {
  BIBLE_CODE: code,
  BIBLE_DIR: dir,
  BIBLE_NAME: name,
  BIBLE_ABBR: abbr,
  BIBLE_LANG: lang = "en",
  BIBLE_HOLDER: holder = null,
  BIBLE_LICENCE: licence,
  BIBLE_LICENCE_URL: licenceUrl = null,
  BIBLE_ATTRIBUTION: attribution,
  BIBLE_SORT: sort = "30",
} = process.env;

if (!code || !dir || !name || !abbr || !licence || !attribution || !process.env.DATABASE_URL) {
  console.error("missing env: code/dir/name/abbr/licence/attribution/DATABASE_URL");
  process.exit(1);
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const stripNotes = (html) =>
  html
    .replace(/<a\b[^>]*class="(?:notemark|xref|cf)"[^>]*>[\s\S]*?<\/a>/gi, " ")
    .replace(/<span\b[^>]*class="popup"[^>]*>[\s\S]*?<\/span>/gi, " ");

const clean = (html) =>
  decode(stripNotes(html).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

const files = readdirSync(dir).filter((f) => /^[1-9A-Z]{3}\d{2,3}\.htm$/.test(f));
const chapters = new Map();
for (const file of files) {
  const book = file.slice(0, 3);
  const number = Number(file.slice(3, file.length - 4));
  const html = readFileSync(join(dir, file), "utf8");
  const parts = html.split(/<span class="verse" id="V(\d+)">/);
  const verses = [];
  for (let i = 1; i < parts.length; i += 2) {
    const text = clean(parts[i + 1] ?? "").replace(/^\d{1,3}\s+/, "");
    const num = Number(parts[i]);
    if (num > 0 && text) verses.push([num, text]);
  }
  if (verses.length) chapters.set(`${book}:${number}`, verses);
}
let total = 0;
for (const v of chapters.values()) total += v.length;
console.log(`${code}: ${chapters.size} chapters, ${total} verses`);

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
        license_holder, license_type, license_url, attribution_html,
        allow_offline, allow_search, allow_copy, allow_download,
        is_default, is_active, sort_order, verse_count, imported_at)
     values ($1,$2,$3,$4,'bundled','ebible',$5,$6,$7,$8,$9,true,true,true,true,false,true,$10,$11,now())
     on conflict (code) do update set
       abbreviation=excluded.abbreviation, name=excluded.name, copyright=excluded.copyright,
       license_holder=excluded.license_holder, license_type=excluded.license_type,
       license_url=excluded.license_url, attribution_html=excluded.attribution_html,
       verse_count=excluded.verse_count, imported_at=now(), is_active=true
     returning id`,
    [code, abbr, name, lang, attribution, holder, licence, licenceUrl, attribution, Number(sort), total],
  );
  const versionId = version.rows[0].id;

  await client.query("delete from public.bible_chapters where version_id = $1", [versionId]);
  const books = await client.query("select id, osis_code from public.bible_books");
  const bookIds = new Map(books.rows.map((r) => [r.osis_code, r.id]));

  const rows = [];
  for (const [key, verses] of chapters) {
    const [book, number] = key.split(":");
    const bookId = bookIds.get(book);
    if (bookId) rows.push({ bookId, number: Number(number), verses });
  }

  const chapterIds = new Map();
  for (let i = 0; i < rows.length; i += 200) {
    const slice = rows.slice(i, i + 200);
    const params = [];
    const values = slice.map((row, index) => {
      const b = index * 4;
      params.push(versionId, row.bookId, row.number, row.verses.length);
      return `($${b + 1},$${b + 2},$${b + 3},$${b + 4})`;
    });
    const inserted = await client.query(
      `insert into public.bible_chapters (version_id, book_id, number, verse_count)
       values ${values.join(",")} returning id, book_id, number`,
      params,
    );
    for (const r of inserted.rows) chapterIds.set(`${r.book_id}:${r.number}`, r.id);
  }

  let written = 0;
  let batch = [];
  const flush = async () => {
    if (!batch.length) return;
    const params = [];
    const values = batch.map((row, index) => {
      const b = index * 3;
      params.push(row[0], row[1], row[2]);
      return `($${b + 1},$${b + 2},$${b + 3})`;
    });
    await client.query(
      `insert into public.bible_verses (chapter_id, number, text) values ${values.join(",")}`,
      params,
    );
    written += batch.length;
    batch = [];
  };
  for (const row of rows) {
    const chapterId = chapterIds.get(`${row.bookId}:${row.number}`);
    if (!chapterId) continue;
    for (const [number, text] of row.verses) {
      batch.push([chapterId, number, text]);
      if (batch.length >= 400) await flush();
    }
  }
  await flush();

  const bad = await client.query(
    `select count(*)::int as n from public.bible_verses v
       join public.bible_chapters c on c.id = v.chapter_id
      where c.version_id = $1 and v.text like '%' || chr(65533) || '%'`,
    [versionId],
  );

  await client.query("commit");
  console.log(`${code}: imported ${written} verses, ${chapterIds.size} chapters`);
  console.log("replacement characters:", bad.rows[0].n);
  if (bad.rows[0].n > 0) process.exitCode = 1;
} catch (error) {
  await client.query("rollback");
  console.error("import failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
