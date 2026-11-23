-- =============================================================================
-- BETHEL — 0012_events
-- Church events. Registration, reminders and live integration come next.
-- =============================================================================

create table public.event_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 3 and 200),
  description text check (char_length(description) <= 8000),
  category_id uuid references public.event_categories (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text,
  address text,
  online_url text,
  registration_required boolean not null default false,
  registration_deadline timestamptz,
  capacity integer check (capacity is null or capacity > 0),
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_ends_after_start check (ends_at is null or ends_at >= starts_at),
  constraint events_published_needs_time check (status <> 'published' or published_at is not null)
);

create trigger events_set_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

create trigger events_set_published_at
  before insert or update on public.events
  for each row execute function public.set_published_at();

create index events_starts_idx on public.events (starts_at);
create index events_status_idx on public.events (status, starts_at);

alter table public.event_categories enable row level security;
alter table public.event_categories force row level security;
alter table public.events enable row level security;
alter table public.events force row level security;

create policy event_categories_read on public.event_categories
  for select to anon, authenticated using (true);

create policy events_public_read on public.events
  for select to anon, authenticated
  using (status = 'published' and published_at <= now() and visibility = 'public');

create policy events_staff_read on public.events
  for select to authenticated using (private.has_permission('event:update'));

create policy events_staff_insert on public.events
  for insert to authenticated
  with check (private.has_permission('event:create') and created_by = (select auth.uid()));

create policy events_staff_update on public.events
  for update to authenticated
  using (private.has_permission('event:update'))
  with check (private.has_permission('event:update'));

grant select on public.event_categories to anon, authenticated;
grant select on public.events to anon;
grant select, insert, update, delete on public.events to authenticated;
grant all on public.event_categories, public.events to service_role;

insert into public.event_categories (slug, name, sort_order) values
  ('sunday', 'Sunday worship', 10),
  ('prayer', 'Prayer meeting', 20),
  ('bible_study', 'Bible study', 30),
  ('revival', 'Revival', 40),
  ('convention', 'Convention', 50),
  ('youth', 'Youth programme', 60),
  ('outreach', 'Outreach', 70),
  ('special', 'Special programme', 80)
on conflict (slug) do nothing;
