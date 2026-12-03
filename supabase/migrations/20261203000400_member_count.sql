-- =============================================================================
-- BETHEL — guarded member count for the admin dashboard
-- public.profiles is owner-only by RLS, so a plain count returns the caller's
-- row. This function returns the true count only to roles holding member:read.
-- =============================================================================

create or replace function public.member_count()
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when private.has_permission('member:read')
      then (select count(*)::int from public.profiles where deleted_at is null)
    else 0
  end;
$$;

revoke all on function public.member_count() from public;
grant execute on function public.member_count() to authenticated;
