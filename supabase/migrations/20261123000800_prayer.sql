-- =============================================================================
-- BETHEL — 0008_prayer
-- Two systems, deliberately separate (§10B):
--   personal_prayer_entries  → owner only. No staff policy exists. Ever.
--   church_prayer_requests   → submitted to the church; staff see assigned.
-- There is no FK, view, export or RPC that joins them.
-- =============================================================================

create table public.prayer_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table public.personal_prayer_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.prayer_categories (id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '' check (char_length(body) <= 8000),
  prayed_at timestamptz not null default now(),
  reminder_at timestamptz,
  answered_at timestamptz,
  answer_note text check (char_length(answer_note) <= 4000),
  is_archived boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger prayer_entries_set_updated_at
  before update on public.personal_prayer_entries
  for each row execute function public.set_updated_at();

create index prayer_entries_owner_idx
  on public.personal_prayer_entries (user_id, prayed_at desc);

create table public.church_prayer_requests (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 8000),
  category_id uuid references public.prayer_categories (id) on delete set null,
  is_anonymous boolean not null default false,
  is_confidential boolean not null default false,
  wants_follow_up boolean not null default false,
  contact_name text,
  contact_email text,
  contact_phone text,
  consent_given boolean not null default false,
  consent_at timestamptz,
  status public.prayer_status not null default 'submitted',
  assigned_to uuid references public.profiles (id) on delete set null,
  internal_notes text,
  resolved_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint prayer_requests_consent check (consent_given)
);

comment on table public.church_prayer_requests is
  'Confidential by default. Staff see only rows assigned to them unless they hold prayer_request:read_all.';

create trigger prayer_requests_set_updated_at
  before update on public.church_prayer_requests
  for each row execute function public.set_updated_at();

create index prayer_requests_status_idx
  on public.church_prayer_requests (status, created_at desc);
create index prayer_requests_assigned_idx
  on public.church_prayer_requests (assigned_to);

alter table public.prayer_categories enable row level security;
alter table public.prayer_categories force row level security;
alter table public.personal_prayer_entries enable row level security;
alter table public.personal_prayer_entries force row level security;
alter table public.church_prayer_requests enable row level security;
alter table public.church_prayer_requests force row level security;

create policy prayer_categories_read on public.prayer_categories
  for select to anon, authenticated using (true);

-- Owner only. There is no staff path, by design.
create policy prayer_entries_own on public.personal_prayer_entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Anyone may submit with explicit consent; identity is optional.
create policy prayer_requests_insert on public.church_prayer_requests
  for insert to anon, authenticated
  with check (
    consent_given = true
    and (submitted_by is null or submitted_by = (select auth.uid()))
  );

create policy prayer_requests_own_read on public.church_prayer_requests
  for select to authenticated
  using ((select auth.uid()) = submitted_by);

create policy prayer_requests_team_read on public.church_prayer_requests
  for select to authenticated
  using (
    private.has_permission('prayer_request:read_all')
    or (
      private.has_permission('prayer_request:read_assigned')
      and assigned_to = (select auth.uid())
    )
  );

create policy prayer_requests_team_update on public.church_prayer_requests
  for update to authenticated
  using (
    private.has_permission('prayer_request:read_all')
    or (
      private.has_permission('prayer_request:read_assigned')
      and assigned_to = (select auth.uid())
    )
  )
  with check (
    private.has_permission('prayer_request:read_all')
    or private.has_permission('prayer_request:read_assigned')
  );

grant select on public.prayer_categories to anon, authenticated;
grant select, insert, update, delete on public.personal_prayer_entries to authenticated;
grant insert on public.church_prayer_requests to anon;
grant select, insert, update on public.church_prayer_requests to authenticated;
grant all on public.prayer_categories, public.personal_prayer_entries, public.church_prayer_requests to service_role;

insert into public.prayer_categories (slug, name, sort_order) values
  ('personal', 'Personal', 10),
  ('family', 'Family', 20),
  ('health', 'Health', 30),
  ('financial', 'Financial', 40),
  ('career', 'Career', 50),
  ('marriage', 'Marriage', 60),
  ('children', 'Children', 70),
  ('spiritual_growth', 'Spiritual growth', 80),
  ('church', 'Church', 90),
  ('nation', 'Nation', 100),
  ('other', 'Other', 110)
on conflict (slug) do nothing;
