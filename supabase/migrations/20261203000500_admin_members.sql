-- =============================================================================
-- BETHEL — admin member directory and role management
--
-- public.profiles is owner-only, so staff screens use guarded SECURITY DEFINER
-- functions. Contact fields are returned only to roles holding
-- member:read_contact (super_admin by default).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Directory
-- ---------------------------------------------------------------------------
create or replace function public.admin_member_count(p_search text default null)
returns integer
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  term text := nullif(trim(coalesce(p_search, '')), '');
  total integer;
begin
  if not private.has_permission('member:read') then
    return 0;
  end if;

  select count(*)::int
    into total
    from public.profiles p
   where p.deleted_at is null
     and (
       term is null
       or p.display_name ilike '%' || term || '%'
       or (
         private.has_permission('member:read_contact')
         and p.email ilike '%' || term || '%'
       )
     );

  return coalesce(total, 0);
end;
$$;

create or replace function public.admin_member_directory(
  p_search text default null,
  p_limit integer default 50,
  p_offset integer default 0
)
returns table (
  id uuid,
  display_name text,
  email text,
  phone text,
  is_member boolean,
  created_at timestamptz,
  last_seen_at timestamptz,
  roles text[],
  department_count integer
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  term text := nullif(trim(coalesce(p_search, '')), '');
  can_see_contact boolean := private.has_permission('member:read_contact');
begin
  if not private.has_permission('member:read') then
    return;
  end if;

  return query
    select
      p.id,
      p.display_name,
      case when can_see_contact then p.email else null end as email,
      case when can_see_contact then p.phone else null end as phone,
      p.is_member,
      p.created_at,
      p.last_seen_at,
      coalesce(
        array_agg(distinct r.code) filter (where r.code is not null),
        '{}'::text[]
      ) as roles,
      (
        select count(*)::int
        from public.department_members m
        where m.user_id = p.id and m.status = 'active'
      ) as department_count
    from public.profiles p
    left join public.user_roles ur on ur.user_id = p.id
    left join public.roles r on r.id = ur.role_id
    where p.deleted_at is null
      and (
        term is null
        or p.display_name ilike '%' || term || '%'
        or (can_see_contact and p.email ilike '%' || term || '%')
      )
    group by p.id
    order by p.created_at desc
    limit greatest(1, least(coalesce(p_limit, 50), 100))
    offset greatest(0, coalesce(p_offset, 0));
end;
$$;

create or replace function public.admin_member_detail(p_id uuid)
returns table (
  id uuid,
  display_name text,
  email text,
  phone text,
  is_member boolean,
  onboarded_at timestamptz,
  created_at timestamptz,
  last_seen_at timestamptz,
  roles text[],
  departments jsonb
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  can_see_contact boolean := private.has_permission('member:read_contact');
begin
  if not private.has_permission('member:read') then
    return;
  end if;

  return query
    select
      p.id,
      p.display_name,
      case when can_see_contact then p.email else null end as email,
      case when can_see_contact then p.phone else null end as phone,
      p.is_member,
      p.onboarded_at,
      p.created_at,
      p.last_seen_at,
      coalesce(
        array_agg(distinct r.code) filter (where r.code is not null),
        '{}'::text[]
      ) as roles,
      coalesce(
        (
          select jsonb_agg(
                   jsonb_build_object(
                     'name', d.name,
                     'slug', d.slug,
                     'status', m.status,
                     'role', m.role
                   )
                   order by d.name
                 )
          from public.department_members m
          join public.departments d on d.id = m.department_id
          where m.user_id = p.id
        ),
        '[]'::jsonb
      ) as departments
    from public.profiles p
    left join public.user_roles ur on ur.user_id = p.id
    left join public.roles r on r.id = ur.role_id
    where p.id = p_id and p.deleted_at is null
    group by p.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Role grant / revoke (super_admin holds role:grant and role:revoke)
-- ---------------------------------------------------------------------------
create or replace function public.admin_grant_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  role_id uuid;
begin
  if not private.has_permission('role:grant') then
    raise exception 'not authorised';
  end if;

  select id into role_id from public.roles where code = p_role;
  if role_id is null then
    raise exception 'unknown role';
  end if;

  insert into public.admin_users (user_id, is_active)
  values (p_user, true)
  on conflict (user_id) do update set is_active = true;

  insert into public.user_roles (user_id, role_id, granted_by)
  values (p_user, role_id, (select auth.uid()))
  on conflict do nothing;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, diff)
  values (
    (select auth.uid()),
    'member.role_grant',
    'profile',
    p_user,
    jsonb_build_object('role', p_role)
  );
end;
$$;

create or replace function public.admin_revoke_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  role_id uuid;
  remaining integer;
begin
  if not private.has_permission('role:revoke') then
    raise exception 'not authorised';
  end if;

  select id into role_id from public.roles where code = p_role;
  if role_id is null then
    raise exception 'unknown role';
  end if;

  if p_user = (select auth.uid())
     and p_role = 'super_admin'
     and (
       select count(*)
       from public.user_roles ur
       join public.roles r on r.id = ur.role_id
       where r.code = 'super_admin'
     ) <= 1 then
    raise exception 'cannot remove the last super admin';
  end if;

  delete from public.user_roles
  where user_id = p_user and role_id = role_id;

  select count(*)::int into remaining
  from public.user_roles
  where user_id = p_user;

  if remaining = 0 then
    update public.admin_users set is_active = false where user_id = p_user;
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, diff)
  values (
    (select auth.uid()),
    'member.role_revoke',
    'profile',
    p_user,
    jsonb_build_object('role', p_role)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on function public.admin_member_count(text) from public;
revoke all on function public.admin_member_directory(text, integer, integer) from public;
revoke all on function public.admin_member_detail(uuid) from public;
revoke all on function public.admin_grant_role(uuid, text) from public;
revoke all on function public.admin_revoke_role(uuid, text) from public;

grant execute on function public.admin_member_count(text) to authenticated;
grant execute on function public.admin_member_directory(text, integer, integer) to authenticated;
grant execute on function public.admin_member_detail(uuid) to authenticated;
grant execute on function public.admin_grant_role(uuid, text) to authenticated;
grant execute on function public.admin_revoke_role(uuid, text) to authenticated;
