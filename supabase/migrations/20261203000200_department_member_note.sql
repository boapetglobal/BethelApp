-- =============================================================================
-- BETHEL — expose the member's join note to approvers
-- The note is optional and only returned by the approver-guarded RPC; active
-- members still get the roster without it.
-- =============================================================================

drop function if exists public.department_member_list(uuid);

create function public.department_member_list(p_department uuid)
returns table (
  user_id uuid,
  display_name text,
  role text,
  status text,
  joined_at timestamptz,
  requested_at timestamptz,
  note text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if (select auth.uid()) is null then
    return;
  end if;

  if private.has_permission('department:approve')
     or private.has_permission('department:manage') then
    return query
      select
        m.user_id,
        coalesce(nullif(p.display_name, ''), 'Member') as display_name,
        m.role,
        m.status,
        m.joined_at,
        m.created_at as requested_at,
        m.note
      from public.department_members m
      join public.profiles p on p.id = m.user_id
      where m.department_id = p_department
      order by
        case m.status
          when 'pending' then 0
          when 'active' then 1
          else 2
        end,
        m.created_at;
  elsif exists (
    select 1 from public.department_members m
    where m.department_id = p_department
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  ) then
    return query
      select
        m.user_id,
        coalesce(nullif(p.display_name, ''), 'Member') as display_name,
        m.role,
        m.status,
        m.joined_at,
        m.created_at as requested_at,
        null::text as note
      from public.department_members m
      join public.profiles p on p.id = m.user_id
      where m.department_id = p_department and m.status = 'active'
      order by
        case when m.role = 'leader' then 0 else 1 end,
        p.display_name;
  end if;
end;
$$;

revoke all on function public.department_member_list(uuid) from public;
grant execute on function public.department_member_list(uuid) to authenticated;
