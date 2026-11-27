/**
 * Imports the December devotional booklet (markdown) into `devotionals`.
 *
 * Usage: DATABASE_URL=... node scripts/import-devotionals.mjs <file.md> [draft|published]
 *
 * Expects headings: "## DECEMBER 1 — TITLE", then Scripture, quoted verse,
 * body, "**PRAYER FOR TODAY**", "**DECLARATION**", "**FURTHER STUDY:**",
 * "**DAILY BIBLE READING:**".
 */
import { readFileSync } from "node:fs";
import pg from "pg";

const [file, statusArg = "published"] = process.argv.slice(2);
if (!file || !process.env.DATABASE_URL) {
  console.error("usage: DATABASE_URL=... node scripts/import-devotionals.mjs <file.md> [draft|published]");
  process.exit(1);
}
const status = statusArg === "draft" ? "draft" : "published";
const year = 2026;
const author = "Pastor Olajide";

const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const blocks = [...text.matchAll(/^##\s+DECEMBER\s+(\d{1,2})\s*[—-]\s*(.+)$/gm)];
if (blocks.length === 0) {
  console.error("no '## DECEMBER n — Title' headings found");
  process.exit(1);
}
console.log("days found:", blocks.length);

const parse = (block) => {
  const lines = block.split("\n").map((l) => l.trim());
  let scriptureRef = null;
  let scriptureText = null;
  const body = [];
  let prayer = null;
  let declaration = null;
  let further = null;
  let reading = null;
  let section = "body";

  for (const raw of lines) {
    const line = raw.replace(/^\*\*|\*\*$/g, "").trim();
    if (!line) {
      body.push("");
      continue;
    }
    if (/^Scripture\s*:/i.test(line)) {
      scriptureRef = line.replace(/^Scripture\s*:\s*/i, "");
      continue;
    }
    if (/^PRAYER FOR TODAY/i.test(line)) {
      section = "prayer";
      continue;
    }
    if (/^DECLARATION/i.test(line)) {
      section = "declaration";
      continue;
    }
    if (/^FURTHER STUDY/i.test(line)) {
      further = line.replace(/^FURTHER STUDY\s*:?\s*/i, "");
      section = "tail";
      continue;
    }
    if (/^DAILY BIBLE READING/i.test(line)) {
      reading = line.replace(/^DAILY BIBLE READING\s*:?\s*/i, "");
      continue;
    }
    if (/^[—–-]{3,}$/.test(line)) continue;

    if (section === "body") {
      if (/^["“].*["”]$/.test(line) && !scriptureText) {
        scriptureText = line.replace(/^["“]|["”]$/g, "");
      } else {
        body.push(line);
      }
    } else if (section === "prayer") {
      prayer = prayer ? `${prayer} ${line}` : line;
    } else if (section === "declaration") {
      declaration = declaration ? `${declaration} ${line}` : line;
    }
  }

  const bodyText = body.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { scriptureRef, scriptureText, bodyText, prayer, declaration, further, reading };
};

const doc = (bodyText) => ({
  type: "doc",
  content: bodyText
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((paragraph) => ({
      type: "paragraph",
      content: [{ type: "text", text: paragraph.replace(/\n/g, " ") }],
    })),
});

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 300_000,
});
await client.connect();

let written = 0;
try {
  await client.query("begin");

  for (let i = 0; i < blocks.length; i += 1) {
    const day = Number(blocks[i][1]);
    const title = blocks[i][2].trim();
    const start = blocks[i].index + blocks[i][0].length;
    const end = i + 1 < blocks.length ? blocks[i + 1].index : text.length;
    const parsed = parse(text.slice(start, end));

    const date = `${year}-12-${String(day).padStart(2, "0")}`;
    const slug = `${date}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50)}`;
    const application = [
      parsed.further ? `Further study: ${parsed.further}` : null,
      parsed.reading ? `Daily Bible reading: ${parsed.reading}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

    await client.query(
      `insert into public.devotionals
         (slug, title, devotional_date, scripture_reference, scripture_text,
          content_json, content_text, excerpt, prayer, reflection, application,
          author_name, status, visibility, published_at)
       values ($1,$2,$3::date,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,'public', now())
       on conflict (devotional_date) where deleted_at is null do update set
         slug = excluded.slug, title = excluded.title,
         scripture_reference = excluded.scripture_reference,
         scripture_text = excluded.scripture_text,
         content_json = excluded.content_json, content_text = excluded.content_text,
         excerpt = excluded.excerpt, prayer = excluded.prayer,
         reflection = excluded.reflection, application = excluded.application,
         author_name = excluded.author_name, status = excluded.status,
         published_at = coalesce(public.devotionals.published_at, now())`,
      [
        slug,
        title,
        date,
        parsed.scriptureRef,
        parsed.scriptureText,
        JSON.stringify(doc(parsed.bodyText)),
        parsed.bodyText,
        parsed.bodyText.slice(0, 180),
        parsed.prayer,
        parsed.declaration,
        application || null,
        author,
        status,
      ],
    );
    written += 1;
  }

  await client.query("commit");
  console.log(`imported ${written} devotionals for December ${year} as ${status}`);
} catch (error) {
  await client.query("rollback");
  console.error("import failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
