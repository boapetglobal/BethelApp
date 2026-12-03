/**
 * Executed RLS suite for departments. Creates throwaway auth users and rows
 * inside ONE transaction, exercises the policies with real role switching, and
 * rolls everything back. Nothing is left in the database.
 *
 * Usage:
 *   $env:DATABASE_URL = "postgresql://..."   # service connection, never commit
 *   node scripts/verify-departments-rls.mjs
 */
import pg from "pg";

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  statement_timeout: 120_000,
});
await client.connect();

const failures = [];
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures.push(name);
}

const dept = (
  await client.query("select id from public.departments where slug = 'choir'")
).rows[0]?.id;
if (!dept) throw new Error("choir department missing");

await client.query("begin");

async function makeUser(label, roleCode = null) {
  const email = `dept.rls.${label}.${Date.now()}.${Math.random().toString(36).slice(2)}@example.invalid`;
  const inserted = await client.query(
    `insert into auth.users
       (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change)
     values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
             $1, crypt('Tmp-' || gen_random_uuid()::text, gen_salt('bf')), now(),
             '{"provider":"email","providers":["email"]}'::jsonb,
             jsonb_build_object('display_name', $2::text), now(), now(), '', '', '', '')
     returning id`,
    [email, `RLS ${label}`],
  );
  const id = inserted.rows[0].id;
  if (roleCode) {
    await client.query("insert into public.admin_users (user_id, is_active) values ($1, true)", [id]);
    await client.query(
      "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where code = $2",
      [id, roleCode],
    );
  }
  return id;
}

try {
  const member = await makeUser("member");
  const other = await makeUser("other");
  const admin = await makeUser("admin", "church_admin");

  /* 1. A member can ask to join, cannot approve themselves, cannot post yet. */
  await client.query("savepoint t1");
  await client.query("set local role authenticated");
  await client.query("select set_config('request.jwt.claim.sub', $1, true)", [member]);

  const before = await client.query(
    "select my_status from public.department_directory() where id = $1",
    [dept],
  );
  check("directory starts with no membership", before.rows[0]?.my_status === null);

  const memberCount = await client.query("select public.member_count() as n");
  check("member cannot read the church member count", Number(memberCount.rows[0]?.n) === 0);

  await client.query(
    `insert into public.department_members (department_id, user_id, status, role, note)
     values ($1, $2, 'pending', 'member', 'RLS test')`,
    [dept, member],
  );
  const afterRequest = await client.query(
    "select my_status from public.department_directory() where id = $1",
    [dept],
  );
  check("member sees their pending request", afterRequest.rows[0]?.my_status === "pending");

  const selfApprove = await client.query(
    `update public.department_members set status = 'active'
     where department_id = $1 and user_id = $2`,
    [dept, member],
  );
  check("member cannot approve themselves", selfApprove.rowCount === 0);

  await client.query("savepoint post");
  let blockedPost = false;
  try {
    await client.query(
      `insert into public.department_messages (department_id, author_id, body)
       values ($1, $2, 'should be blocked')`,
      [dept, member],
    );
  } catch {
    blockedPost = true;
    await client.query("rollback to savepoint post");
  }
  check("pending member cannot post to chat", blockedPost);
  await client.query("rollback to savepoint t1");

  /* 2. Active member can post; an outsider cannot read or delete. */
  await client.query("savepoint t2");
  await client.query(
    `insert into public.department_members (department_id, user_id, status, role)
     values ($1, $2, 'active', 'member')`,
    [dept, member],
  );
  await client.query("set local role authenticated");
  await client.query("select set_config('request.jwt.claim.sub', $1, true)", [member]);

  const posted = await client.query(
    `insert into public.department_messages (department_id, author_id, body)
     values ($1, $2, 'RLS suite message')
     returning id`,
    [dept, member],
  );
  check("active member can post", posted.rowCount === 1);
  const messageId = posted.rows[0]?.id;

  const ownFeed = await client.query(
    "select count(*)::int as n from public.department_messages where department_id = $1",
    [dept],
  );
  check("active member reads the chat", (ownFeed.rows[0]?.n ?? 0) >= 1);

  await client.query("select set_config('request.jwt.claim.sub', $1, true)", [other]);
  const outsiderFeed = await client.query(
    "select count(*)::int as n from public.department_messages where department_id = $1",
    [dept],
  );
  check("non-member reads no messages", outsiderFeed.rows[0]?.n === 0);

  const outsiderDelete = await client.query(
    "delete from public.department_messages where id = $1",
    [messageId],
  );
  check("non-member cannot delete a message", outsiderDelete.rowCount === 0);

  await client.query("select set_config('request.jwt.claim.sub', $1, true)", [member]);
  const ownDelete = await client.query("delete from public.department_messages where id = $1", [
    messageId,
  ]);
  check("author can delete their message", ownDelete.rowCount === 1);
  await client.query("rollback to savepoint t2");

  /* 2b. A profile rename updates the chat name snapshot. */
  await client.query("savepoint t2b");
  await client.query(
    `insert into public.department_members (department_id, user_id, status, role)
     values ($1, $2, 'active', 'member')`,
    [dept, member],
  );
  await client.query(
    `insert into public.department_messages (department_id, author_id, body)
     values ($1, $2, 'name sync check')`,
    [dept, member],
  );
  await client.query("update public.profiles set display_name = 'Renamed Member' where id = $1", [
    member,
  ]);
  const renamed = await client.query(
    "select author_name from public.department_messages where author_id = $1 and body = 'name sync check'",
    [member],
  );
  check(
    "profile rename updates chat author name",
    renamed.rows[0]?.author_name === "Renamed Member",
  );
  await client.query("rollback to savepoint t2b");

  /* 3. An approver can approve and remove a request. */
  await client.query("savepoint t3");
  await client.query(
    `insert into public.department_members (department_id, user_id, status, role)
     values ($1, $2, 'pending', 'member')`,
    [dept, other],
  );
  await client.query("set local role authenticated");
  await client.query("select set_config('request.jwt.claim.sub', $1, true)", [admin]);

  const adminCount = await client.query("select public.member_count() as n");
  check("admin reads the church member count", Number(adminCount.rows[0]?.n) >= 1);

  const approved = await client.query(
    `update public.department_members set status = 'active'
     where department_id = $1 and user_id = $2`,
    [dept, other],
  );
  check("approver can approve a request", approved.rowCount === 1);

  const removed = await client.query(
    "delete from public.department_members where department_id = $1 and user_id = $2",
    [dept, other],
  );
  check("approver can remove a member", removed.rowCount === 1);
  await client.query("rollback to savepoint t3");

  /* 4. Anonymous visitors read the directory, never the chat table. */
  await client.query("savepoint t4");
  await client.query("set local role anon");
  const anonDirectory = await client.query(
    "select count(*)::int as n from public.department_directory()",
  );
  check("anon reads the department directory", anonDirectory.rows[0]?.n >= 10);

  await client.query("savepoint chat");
  let anonChat = null;
  try {
    anonChat = await client.query("select count(*)::int as n from public.department_messages");
  } catch {
    await client.query("rollback to savepoint chat");
  }
  check("anon reads no chat rows", anonChat ? anonChat.rows[0]?.n === 0 : true);
  await client.query("rollback to savepoint t4");

  await client.query("rollback");
  console.log("\nrolled back: no test users or rows were kept");
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
}

await client.end();

console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nall checks passed");
process.exit(failures.length ? 1 : 0);
