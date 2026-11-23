/**
 * Applies supabase/migrations/*.sql to a remote Postgres, in filename order,
 * each file inside a transaction.
 *
 * Why not `supabase db push`: it needs an initialised local project and
 * silently reports "up to date" otherwise. This script makes the action
 * explicit and reports exactly what ran.
 *
 * Usage (never commit the URL):
 *   $env:DATABASE_URL = "postgresql://postgres.<ref>:<password>@<host>:5432/postgres"
 *   node scripts/apply-migrations.mjs
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const dir = join(process.cwd(), "supabase", "migrations");
const files = readdirSync(dir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.error("No migrations found in", dir);
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 120_000,
});

await client.connect();
console.log("connected");

// Track versions the way the Supabase CLI does, so future `db push` runs agree.
await client.query(`
  create schema if not exists supabase_migrations;
  create table if not exists supabase_migrations.schema_migrations (
    version text primary key,
    statements text[],
    name text
  );
`);

for (const file of files) {
  const version = file.split("_")[0];
  const applied = await client.query(
    "select 1 from supabase_migrations.schema_migrations where version = $1",
    [version],
  );

  if (applied.rowCount > 0) {
    console.log(`skip  ${file} (already recorded)`);
    continue;
  }

  const sql = readFileSync(join(dir, file), "utf8");
  process.stdout.write(`apply ${file} ... `);

  try {
    await client.query("begin");
    await client.query(sql);
    await client.query(
      "insert into supabase_migrations.schema_migrations (version, statements, name) values ($1, $2, $3)",
      [version, [sql], file],
    );
    await client.query("commit");
    console.log("ok");
  } catch (error) {
    await client.query("rollback");
    console.log("FAILED");
    console.error(error.message);
    if (error.position) console.error(`at position ${error.position}`);
    process.exitCode = 1;
    break;
  }
}

const tables = await client.query(`
  select table_name
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by table_name
`);
console.log(`public tables (${tables.rowCount}): ${tables.rows.map((r) => r.table_name).join(", ")}`);

await client.end();
