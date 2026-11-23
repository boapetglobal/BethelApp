/**
 * Confirms an account exists and holds administrative access.
 * Usage: node scripts/check-admin.mjs someone@example.com
 */
import pg from "pg";

const email = process.argv[2];
if (!email || !process.env.DATABASE_URL) {
  console.error("usage: DATABASE_URL=... node scripts/check-admin.mjs <email>");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
await client.connect();

const account = await client.query(
  `select u.id, u.email, (u.email_confirmed_at is not null) as confirmed, p.display_name
   from auth.users u
   left join public.profiles p on p.id = u.id
   where u.email = $1`,
  [email],
);

if (account.rowCount === 0) {
  console.log(`No account found for ${email}. Register in the app first.`);
  await client.end();
  process.exit(1);
}

console.log("account:", JSON.stringify(account.rows[0]));

const roles = await client.query(
  `select r.code, au.is_active
   from auth.users u
   join public.user_roles ur on ur.user_id = u.id
   join public.roles r on r.id = ur.role_id
   left join public.admin_users au on au.user_id = u.id
   where u.email = $1`,
  [email],
);

console.log("roles:", JSON.stringify(roles.rows));

const perms = await client.query(
  `select count(*)::int as n
   from public.permissions p
   join public.role_permissions rp on rp.permission_id = p.id
   join public.roles r on r.id = rp.role_id
   where r.code = 'super_admin'`,
);

console.log("super_admin permissions:", perms.rows[0].n);
console.log(
  roles.rows.some((row) => row.code === "super_admin" && row.is_active === true)
    ? "RESULT: administrative access confirmed (admin_users active + super_admin)"
    : "RESULT: no active administrative access — check bootstrap_admin.sql",
);

await client.end();
