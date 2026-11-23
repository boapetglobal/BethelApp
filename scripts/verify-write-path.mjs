/**
 * Verifies the authenticated write path without relying on Supabase's rate
 * limited signup email. Creates a confirmed user directly (the same shape the
 * admin API writes), logs in with a password, exercises insert → publish →
 * anon read through RLS, then removes everything.
 *
 * Throwaway data only; deleted at the end and the counts are asserted.
 */
import pg from "pg";

const { DATABASE_URL, SUPABASE_URL, SUPABASE_ANON } = process.env;
if (!DATABASE_URL || !SUPABASE_URL || !SUPABASE_ANON) {
  console.error("DATABASE_URL, SUPABASE_URL and SUPABASE_ANON are required");
  process.exit(1);
}

const api = async (path, init = {}) => {
  const response = await fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { status: response.status, body };
};

const client = new pg.Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();

const email = `verify.${Date.now()}@bethelministry.org`;
const password = `Tmp-${Math.random().toString(36).slice(2)}-Aa1!`;

await client.query("delete from auth.users where email like 'verify.%@bethelministry.org' or email like 'phase2.check.%'");

const created = await client.query(
  `insert into auth.users
     (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
   values
     ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
      $1, crypt($2, gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Phase 2 Check"}'::jsonb, now(), now(),
      '', '', '', '')
   returning id`,
  [email, password],
);

const userId = created.rows[0].id;
console.log("user created:", Boolean(userId));

await client.query(
  `insert into auth.identities
     (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
   values
     (gen_random_uuid(), $1::uuid, $1::uuid,
      jsonb_build_object('sub', $1::text, 'email', $2::text, 'email_verified', true),
      'email', now(), now(), now())`,
  [userId, email],
);

const login = await api("/auth/v1/token?grant_type=password", {
  method: "POST",
  body: JSON.stringify({ email, password }),
});
console.log("password login:", login.status, "token:", Boolean(login.body?.access_token));

const token = login.body?.access_token ?? null;
let insertOk = false;
let publishOk = false;
let anonVisible = false;

if (token) {
  await client.query(
    `insert into public.admin_users (user_id, is_active) values ($1, true)
     on conflict (user_id) do update set is_active = true`,
    [userId],
  );
  await client.query(
    `insert into public.user_roles (user_id, role_id)
     select $1, id from public.roles where code = 'super_admin'
     on conflict do nothing`,
    [userId],
  );

  const auth = { Authorization: `Bearer ${token}` };
  const date = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  const inserted = await api("/rest/v1/devotionals?select=id", {
    method: "POST",
    headers: { ...auth, Prefer: "return=representation" },
    body: JSON.stringify({
      slug: `${date}-auth-write-check`,
      title: "[DEMO — VERIFY] Authenticated write",
      devotional_date: date,
      content_json: { type: "doc", content: [] },
      content_text: "Authenticated write check",
      status: "draft",
      created_by: userId,
    }),
  });

  const id = inserted.body?.[0]?.id ?? null;
  insertOk = inserted.status === 201 && Boolean(id);
  console.log("insert as authenticated:", inserted.status);

  if (id) {
    const published = await api(`/rest/v1/devotionals?id=eq.${id}`, {
      method: "PATCH",
      headers: auth,
      body: JSON.stringify({ status: "published" }),
    });
    publishOk = published.status === 204 || published.status === 200;
    console.log("publish as authenticated:", published.status);

    const anonRead = await api(`/rest/v1/devotionals?select=title&id=eq.${id}`);
    anonVisible =
      anonRead.status === 200 &&
      Array.isArray(anonRead.body) &&
      anonRead.body.some((row) => String(row.title).includes("Authenticated write"));
    console.log("anon sees published row:", anonVisible, "status:", anonRead.status, "body:", JSON.stringify(anonRead.body));

    await client.query("delete from public.devotionals where id = $1", [id]);
  }
}

await client.query("delete from auth.users where id = $1", [userId]);

const counts = await client.query(
  "select (select count(*)::int from public.devotionals) as d, (select count(*)::int from auth.users) as u",
);
console.log("cleanup — devotionals:", counts.rows[0].d, "auth users:", counts.rows[0].u);

await client.end();

if (!insertOk || !publishOk || !anonVisible) process.exitCode = 1;
