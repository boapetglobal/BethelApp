-- =============================================================================
-- BETHEL — bootstrap the first administrator
--
-- Run this ONCE, in the Supabase SQL editor, after:
--   1. migrations 0001–0003 have been applied
--   2. the person has registered (and, ideally, verified their email)
--
-- Replace the email below. This is the only manual privilege grant in the
-- system; every later grant goes through the Phase 8 role-management UI and is
-- written to audit_logs.
-- =============================================================================

-- 1. Check the account exists before granting anything.
select id, display_name, email
from public.profiles
where email = 'bemx2050@gmail.com';

-- 2. Grant the Super Admin role.
insert into public.user_roles (user_id, role_id)
select p.id, r.id
from public.profiles p
cross join public.roles r
where p.email = 'bemx2050@gmail.com'
  and r.code = 'super_admin'
on conflict (user_id, role_id) do nothing;

-- 3. Activate the admin flag (both records are required by design).
insert into public.admin_users (user_id, is_active)
select p.id, true
from public.profiles p
where p.email = 'bemx2050@gmail.com'
on conflict (user_id) do update set is_active = true;

-- 4. Verify: expect one row with role super_admin.
select p.email, r.code as role, au.is_active
from public.profiles p
join public.user_roles ur on ur.user_id = p.id
join public.roles r on r.id = ur.role_id
join public.admin_users au on au.user_id = p.id
where p.email = 'bemx2050@gmail.com';
