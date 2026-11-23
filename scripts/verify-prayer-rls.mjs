/**
 * Prayer RLS proof-by-attack.
 *
 * Proves the privacy claims rather than asserting them:
 *   1. anon may submit a request
 *   2. anon may not read requests or journals
 *   3. a member reads their own journal and nobody else's
 *   4. the prayer team sees assigned requests only
 *   5. the prayer team cannot read journals
 *
 * Temp users/rows are created and removed. Requires DATABASE_URL, SUPABASE_URL,
 * SUPABASE_ANON. Never prints tokens or passwords.
 */
import pg from "pg";

const { DATABASE_URL, SUPABASE_URL, SUPABASE_ANON } = process.env;
if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_ANON) {
  console.error("DATABASE_URL, SUPABASE_URL and SUPABASE_ANON are required");
  process.exit(1);
}

// This suite creates and deletes auth users, prayer requests and journal
// entries. It must never run by accident against production.
if (process.env.ALLOW_DESTRUCTIVE_RLS_SUITE !== "true") {
  console.error(
    "Refusing to run.\n" +
      "This suite creates and deletes throwaway users, requests and journal entries.\n" +
      "Point DATABASE_URL at a staging project and set ALLOW_DESTRUCTIVE_RLS_SUITE=true.",
  );
  process.exit(1);
}

const db = new pg.Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
await db.connect();

const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

async function api(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: {
      apikey: SUPABASE_ANON,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { Prefer: "return=representation" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: response.status, json };
}

const denied = (r) => r.status === 401 || r.status === 403 || r.status === 404 || r.status === 400 ||
  (Array.isArray(r.json) && r.json.length === 0);

async function makeUser(label, roleCode) {
  const email = `rls.${label}.${Date.now()}@bethelministry.org`;
  const password = `Tmp-${Math.random().toString(36).slice(2)}-Aa1!`;
  const inserted = await db.query(
    `insert into auth.users
       (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change)
     values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
             $1, crypt($2, gen_salt('bf')), now(),
             '{"provider":"email","providers":["email"]}'::jsonb,
             '{"display_name":"RLS Check"}'::jsonb, now(), now(), '', '', '', '')
     returning id`,
    [email, password],
  );
  const id = inserted.rows[0].id;
  await db.query(
    `insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
     values (gen_random_uuid(), $1::uuid, $1::uuid,
             jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true),
             'email', now(), now(), now())`,
    [id, email],
  );
  if (roleCode) {
    await db.query("insert into public.admin_users (user_id, is_active) values ($1, true)", [id]);
    await db.query(
      "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where code = $2",
      [id, roleCode],
    );
  }
  const login = await api("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  if (!login.json?.access_token) throw new Error(`login failed for ${label}: ${login.status}`);
  return { id, token: login.json.access_token, email };
}

const stamp = Date.now();
const cleanupUsers = [];

try {
  // --- 1. anon submits a request -------------------------------------------
  // No `Prefer: return=representation`: that would require SELECT, which anon
  // deliberately does not have. The real form inserts without reading back.
  const anonTitle = `[DEMO — VERIFY] anon ${stamp}`;
  const anonSubmit = await fetch(`${SUPABASE_URL}/rest/v1/church_prayer_requests`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      title: anonTitle,
      body: "Anonymous verification request",
      is_anonymous: true,
      is_confidential: true,
      consent_given: true,
      consent_at: new Date().toISOString(),
    }),
  });
  const requestId = anonSubmit.status === 201
    ? (await db.query("select id from public.church_prayer_requests where title = $1", [anonTitle])).rows[0]?.id ?? null
    : null;
  check("anon can submit a prayer request", anonSubmit.status === 201 && Boolean(requestId), `HTTP ${anonSubmit.status}`);

  // --- 2. anon cannot read requests or journals ----------------------------
  const anonReadRequests = await api("/rest/v1/church_prayer_requests?select=id");
  check("anon cannot read prayer requests", denied(anonReadRequests), `HTTP ${anonReadRequests.status}`);

  const anonReadJournal = await api("/rest/v1/personal_prayer_entries?select=id");
  check("anon cannot read journals", denied(anonReadJournal), `HTTP ${anonReadJournal.status}`);

  // --- 3. member journal ownership -----------------------------------------
  const alice = await makeUser("alice");
  cleanupUsers.push(alice.id);
  const bob = await makeUser("bob");
  cleanupUsers.push(bob.id);
  const team = await makeUser("team", "prayer_team");
  cleanupUsers.push(team.id);

  const aliceEntry = await api("/rest/v1/personal_prayer_entries?select=id", {
    method: "POST",
    token: alice.token,
    body: { user_id: alice.id, title: "[DEMO] Alice private", body: "secret", category_id: null },
  });
  check("member can write their own journal", aliceEntry.status === 201, `HTTP ${aliceEntry.status}`);

  const aliceRead = await api("/rest/v1/personal_prayer_entries?select=title", { token: alice.token });
  check("member reads their own journal", Array.isArray(aliceRead.json) && aliceRead.json.length === 1, `rows ${aliceRead.json?.length}`);

  const bobRead = await api("/rest/v1/personal_prayer_entries?select=title", { token: bob.token });
  check("another member cannot read that journal", Array.isArray(bobRead.json) && bobRead.json.length === 0, `rows ${bobRead.json?.length}`);

  const teamRead = await api("/rest/v1/personal_prayer_entries?select=title", { token: team.token });
  check("prayer team cannot read journals", Array.isArray(teamRead.json) && teamRead.json.length === 0, `HTTP ${teamRead.status}, rows ${teamRead.json?.length}`);

  // --- 4. prayer team sees assigned requests only --------------------------
  const unassignedRead = await api("/rest/v1/church_prayer_requests?select=id,submitted_by,assigned_to", { token: team.token });
  const unassignedCount = Array.isArray(unassignedRead.json) ? unassignedRead.json.length : -1;
  console.log(
    "DEBUG team rows:",
    JSON.stringify(unassignedRead.json),
    "teamId:",
    team.id.slice(0, 8),
    "requestId:",
    requestId?.slice(0, 8),
  );
  check("prayer team cannot see unassigned requests", unassignedCount === 0, `rows ${unassignedCount}`);

  await db.query("update public.church_prayer_requests set assigned_to = $1 where id = $2", [team.id, requestId]);

  const assignedRead = await api("/rest/v1/church_prayer_requests?select=id", { token: team.token });
  const assignedCount = Array.isArray(assignedRead.json) ? assignedRead.json.length : -1;
  check("prayer team sees the assigned request", assignedCount === 1, `rows ${assignedCount}`);

  // --- 5. submitter can see their own request ------------------------------
  const bobSubmit = await api("/rest/v1/church_prayer_requests?select=id", {
    method: "POST",
    token: bob.token,
    body: {
      submitted_by: bob.id,
      title: `[DEMO — VERIFY] bob ${stamp}`,
      body: "Named request",
      consent_given: true,
      consent_at: new Date().toISOString(),
    },
  });
  const bobRequestId = bobSubmit.json?.[0]?.id ?? null;
  const bobOwn = await api("/rest/v1/church_prayer_requests?select=id", { token: bob.token });
  const bobSees = Array.isArray(bobOwn.json) && bobOwn.json.some((row) => row.id === bobRequestId);
  check("submitter can see their own request", bobSees);

  const aliceSeesBob = await api("/rest/v1/church_prayer_requests?select=id", { token: alice.token });
  const leaked = Array.isArray(aliceSeesBob.json) && aliceSeesBob.json.some((row) => row.id === bobRequestId);
  check("another member cannot see it", !leaked);
} catch (error) {
  console.error("verification error:", error.message);
  results.push({ name: "unexpected error", pass: false });
} finally {
  await db.query("delete from public.church_prayer_requests where title like '[DEMO — VERIFY]%'");
  await db.query("delete from public.personal_prayer_entries where title like '[DEMO]%'");
  if (cleanupUsers.length > 0) {
    // Belt and braces: remove by owner id as well, in case a title changed.
    await db.query(
      "delete from public.personal_prayer_entries where user_id = any($1::uuid[])",
      [cleanupUsers],
    );
  }
  for (const id of cleanupUsers) {
    await db.query("delete from auth.users where id = $1", [id]);
  }
  // Assert only that the suite's own artefacts are gone. The database may
  // legitimately contain real members and real journal entries, and this test
  // must never judge (or delete) those.
  const testRows = await db.query(
    `select
       (select count(*)::int from public.church_prayer_requests
          where title like '[DEMO — VERIFY]%') as r,
       (select count(*)::int from public.personal_prayer_entries
          where title like '[DEMO]%' or user_id = any($1::uuid[])) as j,
       (select count(*)::int from auth.users where id = any($1::uuid[])) as u`,
    [cleanupUsers],
  );
  const leftover = testRows.rows[0];

  const global = await db.query(
    `select (select count(*)::int from public.church_prayer_requests) as r,
            (select count(*)::int from public.personal_prayer_entries) as j,
            (select count(*)::int from auth.users) as u`,
  );
  console.log(
    "global rows (real data is expected and left untouched) — requests:",
    global.rows[0].r,
    "journal:",
    global.rows[0].j,
    "users:",
    global.rows[0].u,
  );

  const leaked = leftover.r !== 0 || leftover.j !== 0 || leftover.u !== 0;
  console.log("suite artefacts remaining — requests:", leftover.r, "journal:", leftover.j, "users:", leftover.u);
  if (leaked) {
    console.error("::error::The suite left its own test data behind.");
  }
  results.push({ name: "cleanup removes only the suite's own data", pass: !leaked });

  await db.end();

  const failed = results.filter((r) => !r.pass).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed > 0) process.exitCode = 1;
}
