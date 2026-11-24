/**
 * Imports the eBible Yoruba HTML edition (CC BY-SA 4.0, © Biblica, Inc.).
 *
 * Usage: node scripts/import-yoruba.mjs <folder-with-htm-files>
 * Requires DATABASE_URL. Replaces any existing 'yor' chapters.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const dir = process.argv[2];
if (!dir || !process.env.DATABASE_URL) {
  console.error("usage: DATABASE_URL=... node scripts/import-yoruba.mjs <folder>");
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

const clean = (html) =>
  decode(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

const files = readdirSync(dir).filter((name) => /^[1-9A-Z]{3}\d{2,3}\.htm$/.test(name));
if (files.length === 0) {
  console.error("no chapter files found in", dir);
  process.exit(1);
}
console.log("chapter files:", files.length);

const chapters = new Map();
for (const name of files) {
  const code = name.slice(0, 3);
  const number = Number(name.slice(3, name.length - 4));
  const html = readFileSync(join(dir, name), "utf8");

  const parts = html.split(/<span class="verse" id="V(\d+)">/);
  const verses = [];
  for (let i = 1; i < parts.length; i += 2) {
    const num = Number(parts[i]);
    const text = clean(parts[i + 1] ?? "");
    if (num > 0 && text.length > 0) verses.push([num, text]);
  }
  if (verses.length === 0) continue;

  const key = `${code}:${number}`;
  chapters.set(key, verses);
}

let total = 0;
for (const verses of chapters.values()) total += verses.length;
console.log("chapters:", chapters.size, "verses:", total);

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 300_000,
});
await client.connect();

try {
  await client.query("begin");

  const attribution =
    'Bíbélì Mímọ́ (Yorùbá Òde-Onã) © 2009, 2017 Biblica, Inc. Used under CC BY-SA 4.0 — ' +
    '<a href="https://creativecommons.org/licenses/by-sa/4.0/">creativecommons.org/licenses/by-sa/4.0</a>';

  const version = await client.query(
    `insert into public.bible_versions
       (code, abbreviation, name, language_code, storage_mode, provider, copyright,
        license_holder, license_type, license_url, attribution_html,
        allow_offline, allow_search, allow_copy, allow_download,
        is_default, is_active, sort_order, verse_count, imported_at)
     values ('yor','YOR','Bíbélì Mímọ́ (Yorùbá Òde-Onã)','yo','bundled','ebible',
             $1,'Biblica, Inc.','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0',
             $2,true,true,true,true,false,true,20,$3,now())
     on conflict (code) do update set
       name = excluded.name, copyright = excluded.copyright,
       license_holder = excluded.license_holder, license_type = excluded.license_type,
       license_url = excluded.license_url, attribution_html = excluded.attribution_html,
       verse_count = excluded.verse_count, imported_at = now(), is_active = true
     returning id`,
    [
      "© 2009, 2017 Biblica, Inc. Yoruba edition, distributed by eBible.org.",
      attribution,
      total,
    ],
  );
  const versionId = version.rows[0].id;

  await client.query("delete from public.bible_chapters where version_id = $1", [versionId]);

  const books = await client.query("select id, osis_code from public.bible_books");
  const bookIds = new Map(books.rows.map((r) => [r.osis_code, r.id]));

  const missing = new Set();
  const rows = [];
  for (const [key, verses] of chapters) {
    const [code, num] = key.split(":");
    const bookId = bookIds.get(code);
    if (!bookId) {
      missing.add(code);
      continue;
    }
    rows.push({ bookId, number: Number(num), verses });
  }
  if (missing.size > 0) console.log("unmatched book codes:", [...missing].join(", "));

  const chapterIds = new Map();
  for (let offset = 0; offset < rows.length; offset += 200) {
    const slice = rows.slice(offset, offset + 200);
    const params = [];
    const values = slice.map((row, index) => {
      const base = index * 4;
      params.push(versionId, row.bookId, row.number, row.verses.length);
      return `($${base + 1},$${base + 2},$${base + 3},$${base + 4})`;
    });
    const inserted = await client.query(
      `insert into public.bible_chapters (version_id, book_id, number, verse_count)
       values ${values.join(",")}
       returning id, book_id, number`,
      params,
    );
    for (const row of inserted.rows) chapterIds.set(`${row.book_id}:${row.number}`, row.id);
  }

  let written = 0;
  let batch = [];
  const flush = async () => {
    if (batch.length === 0) return;
    const params = [];
    const values = batch.map((row, index) => {
      const base = index * 3;
      params.push(row[0], row[1], row[2]);
      return `($${base + 1},$${base + 2},$${base + 3})`;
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
    "select count(*)::int as n from public.bible_verses v join public.bible_chapters c on c.id = v.chapter_id where c.version_id = $1 and v.text like '%' || chr(65533) || '%'",
    [versionId],
  );

  await client.query("commit");
  console.log(`imported yor: ${written} verses, ${chapterIds.size} chapters`);
  console.log("replacement characters:", bad.rows[0].n);
  if (bad.rows[0].n > 0) process.exitCode = 1;
} catch (error) {
  await client.query("rollback");
  console.error("import failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
