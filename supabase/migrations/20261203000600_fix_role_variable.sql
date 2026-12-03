-- =============================================================================
-- BETHEL — fix ambiguous PL/pgSQL variable in role grant/revoke
-- `role_id` collided with the user_roles.role_id column. Renamed to v_role_id.
-- =============================================================================

create or replace function public.admin_grant_role(p_user uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role_id uuid;
begin
  if not private.has_permission('role:grant') then
    raise exception 'not authorised';
  end if;

  select id into v_role_id from public.roles where code = p_role;
  if v_role_id is null then
    raise exception 'unknown role';
  end if;

  insert into public.admin_users (user_id, is_active)
  values (p_user, true)
  on conflict (user_id) do update set is_active = true;

  insert into public.user_roles (user_id, role_id, granted_by)
  values (p_user, v_role_id, (select auth.uid()))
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
  v_role_id uuid;
  v_remaining integer;
begin
  if not private.has_permission('role:revoke') then
    raise exception 'not authorised';
  end if;

  select id into v_role_id from public.roles where code = p_role;
  if v_role_id is null then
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
  where user_id = p_user and user_roles.role_id = v_role_id;

  select count(*)::int into v_remaining
  from public.user_roles
  where user_id = p_user;

  if v_remaining = 0 then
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

revoke all on function public.admin_grant_role(uuid, text) from public;
revoke all on function public.admin_revoke_role(uuid, text) from public;
grant execute on function public.admin_grant_role(uuid, text) to authenticated;
grant execute on function public.admin_revoke_role(uuid, text) to authenticated;
