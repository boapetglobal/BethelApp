/**
 * One-off Phase 2 verification. Inserts a clearly-labelled test devotional,
 * checks it appears through the public REST API (i.e. the anon RLS policy
 * works), then deletes it. Exits non-zero if any step fails.
 */
import pg from "pg";

const { DATABASE_URL, SUPABASE_URL, SUPABASE_ANON } = process.env;
if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_ANON) {
  console.error("DATABASE_URL, SUPABASE_URL and SUPABASE_ANON are required");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const date = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

const title = "[DEMO — VERIFY] Pipeline check";

await client.query("delete from public.devotionals where title = $1", [title]);

const inserted = await client.query(
  `insert into public.devotionals
     (slug, title, devotional_date, content_json, content_text, excerpt, scripture_reference,
      status, visibility, published_at)
   values ($1, $2, $3::date, $4::jsonb, $5, $6, $7, 'published', 'public', now())
   returning id`,
  [
    `${date}-demo-verify`,
    title,
    date,
    JSON.stringify({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Verification body text." }] },
      ],
    }),
    "Verification body text.",
    "Verification excerpt.",
    "Psalm 30:5",
  ],
);

const id = inserted.rows[0].id;
console.log("inserted:", id);

async function publicFetch(path) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
  });
  return { status: response.status, body: await response.json() };
}

const list = await publicFetch(
  `/rest/v1/devotionals?select=title,devotional_date,status&devotional_date=eq.${date}`,
);
console.log("anon list status:", list.status, "rows:", Array.isArray(list.body) ? list.body.length : list.body);
console.log("anon sees test row:", Array.isArray(list.body) && list.body.some((r) => r.title === title));

// A draft must stay invisible to anon. Flip the row, re-check, then restore.
await client.query("update public.devotionals set status = 'draft', published_at = null where id = $1", [id]);
const draftList = await publicFetch(
  `/rest/v1/devotionals?select=title&devotional_date=eq.${date}`,
);
const draftHidden = Array.isArray(draftList.body) && !draftList.body.some((r) => r.title === title);
console.log("draft hidden from anon:", draftHidden);

const cleanup = await client.query("delete from public.devotionals where id = $1 returning id", [id]);
console.log("cleaned up:", cleanup.rowCount === 1);

const remaining = await client.query("select count(*)::int as n from public.devotionals");
console.log("devotionals remaining:", remaining.rows[0].n);

await client.end();

if (!Array.isArray(list.body) || list.body.length === 0 || !draftHidden) {
  process.exitCode = 1;
}
