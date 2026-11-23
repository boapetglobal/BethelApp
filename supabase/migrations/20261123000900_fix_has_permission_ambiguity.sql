-- =============================================================================
-- BETHEL — 0009_fix_has_permission_ambiguity
--
-- CRITICAL. `private.has_permission(code text)` used `p.code = code` inside a
-- SQL function whose parameter was also named `code`. PostgreSQL resolved the
-- right-hand side to the column, making the predicate `p.code = p.code` — true
-- for every permission the caller held, rather than the one asked for.
--
-- Consequence: any staff member holding one permission passed every check,
-- including `prayer_request:read_all`. The prayer-team deny-suite caught it:
-- an unassigned confidential request was visible to a prayer_team user.
--
-- The parameter is referenced positionally ($1), which cannot collide with a column.
-- =============================================================================

create or replace function private.has_permission(code text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    join public.admin_users au on au.user_id = ur.user_id and au.is_active
    where ur.user_id = (select auth.uid())
      and p.code = $1
  );
$$;

comment on function private.has_permission(text) is
  'True only when the caller holds the exact permission code. Parameter is deliberately not named "code" (see 0009).';

revoke all on function private.has_permission(text) from public;
grant execute on function private.has_permission(text) to authenticated;
