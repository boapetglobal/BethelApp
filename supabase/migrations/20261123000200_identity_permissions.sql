-- =============================================================================
-- BETHEL — 0002_identity_permissions
-- Profiles, RBAC/PBAC tables, app settings, home blocks, audit log.
--
-- Phase 1. Authored but NOT executed in this environment (no Docker/Postgres).
-- Every table here has RLS enabled AND forced. No policy = no access.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  email text,
  phone text,
  avatar_url text,
  locale text not null default 'en',
  timezone text not null default 'Africa/Lagos',
  is_member boolean not null default false,
  onboarded_at timestamptz,
  last_seen_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Member-facing profile. Read/write restricted to the owner; staff access is a limited-column view added in Phase 8.';
comment on column public.profiles.phone is 'Optional. No phone number is required to use the app.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create index profiles_created_at_idx on public.profiles (created_at desc);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------
-- Preferences
-- ---------------------------------------------------------------------------
create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  font_scale numeric(3, 2) not null default 1.00 check (font_scale between 0.90 and 1.30),
  reading_font text not null default 'serif' check (reading_font in ('serif', 'sans')),
  bible_version_id uuid,
  default_prayer_category_id uuid,
  reduced_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;

create policy preferences_select_own on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);

create policy preferences_insert_own on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy preferences_update_own on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Roles and permissions (RBAC + PBAC)
-- ---------------------------------------------------------------------------
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z_]+:[a-z_]+$'),
  description text,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_id uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table public.admin_users (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  is_active boolean not null default true,
  last_admin_login_at timestamptz,
  mfa_enforced boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Second factor for admin access: a staff member needs BOTH this row and a role.';

create index user_roles_role_idx on public.user_roles (role_id);

-- Permission resolution used by every RLS policy and server action.
-- SECURITY DEFINER so it can read the permission tables without recursion.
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
      and p.code = code
  );
$$;

revoke all on function private.has_permission(text) from public;
grant execute on function private.has_permission(text) to authenticated;

alter table public.roles enable row level security;
alter table public.roles force row level security;
alter table public.permissions enable row level security;
alter table public.permissions force row level security;
alter table public.role_permissions enable row level security;
alter table public.role_permissions force row level security;
alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;
alter table public.admin_users enable row level security;
alter table public.admin_users force row level security;

-- Staff may see the vocabulary and their own assignments. Writes are service-role only
-- until the Phase 8 role-management UI exists.
create policy roles_read on public.roles
  for select to authenticated using (true);

create policy permissions_read on public.permissions
  for select to authenticated using (true);

create policy role_permissions_read on public.role_permissions
  for select to authenticated using (true);

create policy user_roles_read_own on public.user_roles
  for select to authenticated using ((select auth.uid()) = user_id);

create policy admin_users_read_own on public.admin_users
  for select to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Settings, home composition, audit
-- ---------------------------------------------------------------------------
create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

comment on table public.app_settings is
  'Server-owned configuration. Only a public subset is readable by clients.';

alter table public.app_settings enable row level security;
alter table public.app_settings force row level security;

create policy app_settings_public_read on public.app_settings
  for select to anon, authenticated
  using (
    key in (
      'church_name',
      'church_short_name',
      'church_identity',
      'church_motto',
      'church_timezone',
      'support_email'
    )
  );

create table public.home_blocks (
  id uuid primary key default gen_random_uuid(),
  block_key text not null unique,
  title text not null,
  sort_order integer not null default 100,
  is_visible boolean not null default true,
  config jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger home_blocks_set_updated_at
  before update on public.home_blocks
  for each row execute function public.set_updated_at();

alter table public.home_blocks enable row level security;
alter table public.home_blocks force row level security;

create policy home_blocks_public_read on public.home_blocks
  for select to anon, authenticated
  using (is_visible = true);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text,
  entity_id uuid,
  diff jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is
  'Append-only. No UPDATE or DELETE policy exists for any role, including super_admin.';

create index audit_logs_created_at_idx on public.audit_logs using brin (created_at);
create index audit_logs_actor_idx on public.audit_logs (actor_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;

create policy audit_logs_read on public.audit_logs
  for select to authenticated
  using (private.has_permission('audit:read'));

-- ---------------------------------------------------------------------------
-- Profile bootstrap
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'display_name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.email
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Seed: roles
-- ---------------------------------------------------------------------------
insert into public.roles (code, name, description) values
  ('super_admin',       'Super Admin',        'Platform configuration, staff and permissions.'),
  ('church_admin',      'Church Admin',       'Runs the ministry presence day to day.'),
  ('devotional_editor', 'Devotional Editor',  'Publishes the daily word.'),
  ('media_admin',       'Media Admin',        'Sermons, audio, video and hymns.'),
  ('prayer_team',       'Prayer Team',        'Assigned prayer requests only.'),
  ('event_admin',       'Event Admin',        'Events, registrations and event communication.'),
  ('discipleship_admin','Discipleship Admin', 'Courses, lessons and quizzes.'),
  ('content_reviewer',  'Content Reviewer',   'Moderates submitted content.')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- Seed: permissions
-- Codes must match lib/permissions.ts exactly (asserted by tests).
-- ---------------------------------------------------------------------------
insert into public.permissions (code) values
  ('devotional:read'), ('devotional:create'), ('devotional:update'),
  ('devotional:publish'), ('devotional:schedule'), ('devotional:archive'),
  ('devotional:delete'), ('devotional:review'),
  ('bible_plan:read'), ('bible_plan:create'), ('bible_plan:update'),
  ('bible_plan:publish'), ('bible_content:manage'),
  ('sermon:read'), ('sermon:create'), ('sermon:update'), ('sermon:publish'),
  ('sermon:delete'), ('sermon:review'),
  ('media:upload'), ('media:delete'), ('media:manage'),
  ('hymn:read'), ('hymn:create'), ('hymn:update'), ('hymn:publish'), ('hymn:delete'),
  ('prayer_request:create'), ('prayer_request:read_own'),
  ('prayer_request:read_assigned'), ('prayer_request:read_all'),
  ('prayer_request:assign'), ('prayer_request:update_status'),
  ('prayer_request:export'),
  -- Exists only to be permanently unassigned; asserted by tests.
  ('prayer_journal:read_any'),
  ('testimony:create'), ('testimony:read_own'), ('testimony:review'),
  ('testimony:approve'), ('testimony:reject'), ('testimony:publish'), ('testimony:delete'),
  ('event:read'), ('event:create'), ('event:update'), ('event:publish'),
  ('event:delete'), ('event:export_registrations'),
  ('announcement:read'), ('announcement:create'), ('announcement:update'),
  ('announcement:publish'), ('announcement:delete'),
  ('notification:campaign_create'), ('notification:campaign_send'),
  ('notification:template_manage'), ('notification:read_logs'),
  ('course:read'), ('course:create'), ('course:update'), ('course:publish'),
  ('course:delete'), ('course:review'), ('quiz:manage'), ('progress:read_aggregate'),
  ('member:read'), ('member:read_contact'), ('member:update'), ('member:delete'),
  ('role:read'), ('role:grant'), ('role:revoke'),
  ('permission:read'), ('permission:assign'),
  ('settings:read'), ('settings:write'), ('home_blocks:write'),
  ('media_assets:manage'), ('audit:read'), ('analytics:read'),
  ('payments:read'), ('payments:refund')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- Seed: role → permission grants (patterns + explicit exclusions)
-- ---------------------------------------------------------------------------
with grants (role_code, pattern) as (
  values
    ('super_admin',       '%'),
    ('church_admin',      'devotional:%'),
    ('church_admin',      'bible_plan:%'),
    ('church_admin',      'sermon:%'),
    ('church_admin',      'media:%'),
    ('church_admin',      'hymn:%'),
    ('church_admin',      'prayer_request:%'),
    ('church_admin',      'testimony:%'),
    ('church_admin',      'event:%'),
    ('church_admin',      'announcement:%'),
    ('church_admin',      'notification:%'),
    ('church_admin',      'course:%'),
    ('church_admin',      'quiz:%'),
    ('church_admin',      'progress:%'),
    ('church_admin',      'member:%'),
    ('church_admin',      'role:read'),
    ('church_admin',      'permission:read'),
    ('church_admin',      'settings:%'),
    ('church_admin',      'home_blocks:%'),
    ('church_admin',      'media_assets:%'),
    ('church_admin',      'audit:read'),
    ('church_admin',      'analytics:read'),
    ('church_admin',      'payments:read'),
    ('devotional_editor', 'devotional:%'),
    ('devotional_editor', 'bible_plan:read'),
    ('devotional_editor', 'media:upload'),
    ('devotional_editor', 'analytics:read'),
    ('media_admin',       'sermon:%'),
    ('media_admin',       'hymn:%'),
    ('media_admin',       'media:%'),
    ('media_admin',       'media_assets:%'),
    ('media_admin',       'notification:campaign_create'),
    ('media_admin',       'analytics:read'),
    ('prayer_team',       'devotional:read'),
    ('prayer_team',       'prayer_request:read_assigned'),
    ('prayer_team',       'prayer_request:assign'),
    ('prayer_team',       'prayer_request:update_status'),
    ('event_admin',       'event:%'),
    ('event_admin',       'announcement:%'),
    ('event_admin',       'notification:campaign_%'),
    ('event_admin',       'analytics:read'),
    ('discipleship_admin','course:%'),
    ('discipleship_admin','quiz:%'),
    ('discipleship_admin','progress:%'),
    ('discipleship_admin','bible_plan:read'),
    ('discipleship_admin','analytics:read'),
    ('content_reviewer',  'devotional:review'),
    ('content_reviewer',  'sermon:review'),
    ('content_reviewer',  'hymn:read'),
    ('content_reviewer',  'testimony:review'),
    ('content_reviewer',  'testimony:approve'),
    ('content_reviewer',  'testimony:reject'),
    ('content_reviewer',  'testimony:publish'),
    ('content_reviewer',  'course:review'),
    ('content_reviewer',  'devotional:read'),
    ('content_reviewer',  'sermon:read')
),
exclusions (role_code, permission_code) as (
  values
    ('church_admin', 'role:grant'),
    ('church_admin', 'role:revoke'),
    ('church_admin', 'permission:assign'),
    ('church_admin', 'member:delete'),
    ('church_admin', 'member:read_contact'),
    ('church_admin', 'payments:refund')
)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from grants g
join public.roles r on r.code = g.role_code
join public.permissions p on p.code like g.pattern
where p.code <> 'prayer_journal:read_any'
  and not exists (
    select 1 from exclusions e
    where e.role_code = g.role_code and e.permission_code = p.code
  )
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Seed: settings + home composition
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value) values
  ('church_name',       '"Christ Mission at Bethel International Ministry"'::jsonb),
  ('church_short_name', '"Christ Mission at Bethel"'::jsonb),
  ('church_identity',   '"Jesu Oloruko Aperire"'::jsonb),
  ('church_motto',      '"Our God Answers Prayers"'::jsonb),
  ('church_timezone',   '"Africa/Lagos"'::jsonb),
  ('support_email',     '""'::jsonb)
on conflict (key) do nothing;

insert into public.home_blocks (block_key, title, sort_order, is_visible) values
  ('greeting',       'Greeting',           10, true),
  ('devotional',     'Today''s Devotional', 20, true),
  ('verse_of_day',   'Verse of the Day',   30, true),
  ('prayer_for_day', 'Prayer for the Day', 40, true),
  ('featured_sermon','Featured Sermon',    50, true),
  ('events',         'Upcoming Events',    60, true),
  ('quick_actions',  'Quick Actions',      70, true),
  ('growth',         'Spiritual Growth',   80, true)
on conflict (block_key) do nothing;
