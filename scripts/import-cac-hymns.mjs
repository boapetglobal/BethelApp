/**
 * Imports the parsed CAC hymn sample into public.hymns.
 *
 * Idempotent: matching slugs are updated in place, so re-running after a parser
 * fix refreshes the text instead of duplicating hymns.
 *
 * Usage:
 *   $env:DATABASE_URL = "postgresql://..."   # never commit this
 *   node scripts/import-cac-hymns.mjs <parsed.json>
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const jsonPath = process.argv[2];
if (!jsonPath) {
  console.error("usage: node scripts/import-cac-hymns.mjs <parsed.json>");
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const hymns = JSON.parse(readFileSync(jsonPath, "utf8"));
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 120_000,
});
await client.connect();

const categories = await client.query(
  "select slug, id from public.hymn_categories where slug in ('worship', 'yoruba')",
);
const categoryId = Object.fromEntries(categories.rows.map((row) => [row.slug, row.id]));

const sourceNote = {
  en: "Source: Christ Apostolic Church Hymn Book (English Version), sample edition.",
  yo: "Source: Christ Apostolic Church Hymn Book (Yoruba Version), sample edition.",
};

let inserted = 0;
let updated = 0;

await client.query("begin");
try {
  for (const hymn of hymns) {
    const result = await client.query(
      `insert into public.hymns
         (slug, number, title, language, category_id, lyrics, scripture_reference, copyright_note, status)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'published')
       on conflict (slug) do update set
         number = excluded.number,
         title = excluded.title,
         language = excluded.language,
         category_id = excluded.category_id,
         lyrics = excluded.lyrics,
         scripture_reference = excluded.scripture_reference,
         copyright_note = excluded.copyright_note,
         status = 'published'
       returning (xmax = 0) as inserted`,
      [
        hymn.slug,
        hymn.number,
        hymn.title,
        hymn.language,
        categoryId[hymn.language === "yo" ? "yoruba" : "worship"] ?? null,
        hymn.lyrics,
        hymn.scriptureReference,
        sourceNote[hymn.language],
      ],
    );
    if (result.rows[0]?.inserted) inserted += 1;
    else updated += 1;
  }
  await client.query("commit");
} catch (error) {
  await client.query("rollback");
  throw error;
}

const counts = await client.query(
  "select language, count(*)::int as n from public.hymns where status = 'published' group by language order by language",
);
console.log({ inserted, updated, published: counts.rows });

await client.end();
