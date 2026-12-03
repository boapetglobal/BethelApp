-- =============================================================================
-- BETHEL — departments, membership and department chat
--
-- Members request to join a department from their account; staff with
-- department:approve admit, decline, suspend or remove them. Each department
-- has its own group chat, readable only by its active members (and staff).
--
-- Names in the member directory and chat are exposed through narrow
-- SECURITY DEFINER functions/triggers: public.profiles itself stays private.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------
insert into public.permissions (code, description) values
  ('department:manage',   'Create, edit and archive departments.'),
  ('department:approve',  'Approve, suspend and remove department members.'),
  ('department:moderate', 'Remove any department chat message.')
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code like 'department:%'
where r.code in ('super_admin', 'church_admin')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  icon text,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger departments_set_updated_at
  before update on public.departments
  for each row execute function public.set_updated_at();

create table public.department_members (
  department_id uuid not null references public.departments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'suspended', 'declined')),
  role text not null default 'member'
    check (role in ('member', 'leader')),
  note text check (note is null or char_length(note) <= 500),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (department_id, user_id)
);

create trigger department_members_set_updated_at
  before update on public.department_members
  for each row execute function public.set_updated_at();

create index department_members_user_idx on public.department_members (user_id);
create index department_members_status_idx on public.department_members (department_id, status);

create table public.department_messages (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  author_name text not null default '',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index department_messages_feed_idx
  on public.department_messages (department_id, created_at);

-- Names are snapshotted on insert so reading the feed never needs a profile
-- join (profiles are owner-only by design).
create or replace function private.set_department_message_author()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  resolved text;
begin
  select coalesce(
           nullif(p.display_name, ''),
           nullif(split_part(coalesce(p.email, ''), '@', 1), ''),
           'Member'
         )
    into resolved
    from public.profiles p
   where p.id = new.author_id;

  new.author_name := coalesce(resolved, 'Member');
  return new;
end;
$$;

revoke all on function private.set_department_message_author() from public;

create trigger department_messages_set_author
  before insert on public.department_messages
  for each row execute function private.set_department_message_author();

-- Old rows carry department_id so realtime DELETE filters work.
alter table public.department_messages replica identity full;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.departments force row level security;
alter table public.department_members enable row level security;
alter table public.department_members force row level security;
alter table public.department_messages enable row level security;
alter table public.department_messages force row level security;

create policy departments_public_read on public.departments
  for select to anon, authenticated
  using (is_active = true);

create policy departments_staff_read on public.departments
  for select to authenticated
  using (private.has_permission('department:manage'));

create policy departments_staff_insert on public.departments
  for insert to authenticated
  with check (private.has_permission('department:manage'));

create policy departments_staff_update on public.departments
  for update to authenticated
  using (private.has_permission('department:manage'))
  with check (private.has_permission('department:manage'));

create policy departments_staff_delete on public.departments
  for delete to authenticated
  using (private.has_permission('department:manage'));

create policy department_members_read on public.department_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_permission('department:manage')
    or private.has_permission('department:approve')
  );

create policy department_members_request on public.department_members
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and role = 'member'
    and exists (
      select 1 from public.departments d
      where d.id = department_id and d.is_active
    )
  );

create policy department_members_staff_update on public.department_members
  for update to authenticated
  using (
    private.has_permission('department:manage')
    or private.has_permission('department:approve')
  )
  with check (
    private.has_permission('department:manage')
    or private.has_permission('department:approve')
  );

create policy department_members_leave on public.department_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_permission('department:manage')
    or private.has_permission('department:approve')
  );

create policy department_messages_read on public.department_messages
  for select to authenticated
  using (
    private.has_permission('department:manage')
    or private.has_permission('department:approve')
    or private.has_permission('department:moderate')
    or exists (
      select 1 from public.department_members m
      where m.department_id = department_messages.department_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
    )
  );

create policy department_messages_post on public.department_messages
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.department_members m
      where m.department_id = department_messages.department_id
        and m.user_id = (select auth.uid())
        and m.status = 'active'
    )
  );

create policy department_messages_delete on public.department_messages
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    or private.has_permission('department:moderate')
    or private.has_permission('department:manage')
    or exists (
      select 1 from public.department_members m
      where m.department_id = department_messages.department_id
        and m.user_id = (select auth.uid())
        and m.role = 'leader'
        and m.status = 'active'
    )
  );

-- ---------------------------------------------------------------------------
-- Public-safe directory RPCs
-- ---------------------------------------------------------------------------
create or replace function public.department_directory()
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  icon text,
  sort_order integer,
  member_count integer,
  my_status text,
  my_role text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    d.id,
    d.slug,
    d.name,
    d.description,
    d.icon,
    d.sort_order,
    coalesce((
      select count(*)::int
      from public.department_members m
      where m.department_id = d.id and m.status = 'active'
    ), 0) as member_count,
    (
      select m.status
      from public.department_members m
      where m.department_id = d.id and m.user_id = (select auth.uid())
    ) as my_status,
    (
      select m.role
      from public.department_members m
      where m.department_id = d.id and m.user_id = (select auth.uid())
    ) as my_role
  from public.departments d
  where d.is_active
  order by d.sort_order, d.name;
$$;

create or replace function public.department_detail(p_slug text)
returns table (
  id uuid,
  slug text,
  name text,
  description text,
  icon text,
  member_count integer,
  my_status text,
  my_role text,
  leader_names text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    d.id,
    d.slug,
    d.name,
    d.description,
    d.icon,
    coalesce((
      select count(*)::int
      from public.department_members m
      where m.department_id = d.id and m.status = 'active'
    ), 0) as member_count,
    (
      select m.status
      from public.department_members m
      where m.department_id = d.id and m.user_id = (select auth.uid())
    ) as my_status,
    (
      select m.role
      from public.department_members m
      where m.department_id = d.id and m.user_id = (select auth.uid())
    ) as my_role,
    (
      select string_agg(coalesce(nullif(p.display_name, ''), 'Member'), ' · ' order by p.display_name)
      from public.department_members m
      join public.profiles p on p.id = m.user_id
      where m.department_id = d.id and m.role = 'leader' and m.status = 'active'
    ) as leader_names
  from public.departments d
  where d.slug = p_slug and d.is_active;
$$;

-- Active members see the active roster; approvers see every status.
create or replace function public.department_member_list(p_department uuid)
returns table (
  user_id uuid,
  display_name text,
  role text,
  status text,
  joined_at timestamptz,
  requested_at timestamptz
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
        m.created_at as requested_at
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
        m.created_at as requested_at
      from public.department_members m
      join public.profiles p on p.id = m.user_id
      where m.department_id = p_department and m.status = 'active'
      order by
        case when m.role = 'leader' then 0 else 1 end,
        p.display_name;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant select on public.departments to anon, authenticated;
grant insert, update, delete on public.departments to authenticated;

grant select, insert, update, delete on public.department_members to authenticated;

grant select, insert, delete on public.department_messages to authenticated;

grant all on public.departments, public.department_members, public.department_messages
  to service_role;

revoke all on function public.department_directory() from public;
revoke all on function public.department_detail(text) from public;
revoke all on function public.department_member_list(uuid) from public;

grant execute on function public.department_directory() to anon, authenticated;
grant execute on function public.department_detail(text) to anon, authenticated;
grant execute on function public.department_member_list(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime for the chat feed
-- ---------------------------------------------------------------------------
do $$
begin
  execute 'alter publication supabase_realtime add table public.department_messages';
exception
  when duplicate_object then null;
  when undefined_object then null;
end;
$$;

-- ---------------------------------------------------------------------------
-- Seed: the departments already shown on the site
-- ---------------------------------------------------------------------------
insert into public.departments (slug, name, description, icon, sort_order) values
  ('choir', 'Choir', 'Leads the congregation in worship and prepares the choir for services.', 'music', 10),
  ('ushers', 'Ushers', 'Welcomes members and guests, and keeps order and seating during services.', 'hand-heart', 20),
  ('media', 'Media', 'Sound, visuals, live streaming and the church online presence.', 'monitor', 30),
  ('protocol', 'Protocol', 'Guest care, coordination and arrangements for special services.', 'shield', 40),
  ('children', 'Children', 'Sunday school and care for the church children.', 'sparkles', 50),
  ('youth', 'Youth', 'Discipleship and activities for teens and young adults.', 'mic', 60),
  ('technical', 'Technical', 'Power, lighting, equipment and facility maintenance.', 'bolt', 70),
  ('cleaning', 'Cleaning', 'Keeps the sanctuary and church grounds clean and ready.', 'brush', 80),
  ('welfare', 'Welfare', 'Care and practical support for members in need.', 'gift', 90),
  ('evangelism', 'Evangelism', 'Outreach, follow-up and bringing people to Christ.', 'megaphone', 100)
on conflict (slug) do nothing;
