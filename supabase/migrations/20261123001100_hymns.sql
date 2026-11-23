-- =============================================================================
-- BETHEL — 0011_hymns
-- Hymn library. Lyrics are church-curated; copyright note is mandatory input so
-- staff cannot publish a protected text by accident.
-- =============================================================================

create table public.hymn_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table public.hymns (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  number integer,
  title text not null check (char_length(title) between 2 and 200),
  author text,
  category_id uuid references public.hymn_categories (id) on delete set null,
  lyrics text not null check (char_length(lyrics) between 10 and 20000),
  scripture_reference text,
  copyright_note text,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hymns_published_needs_time check (status <> 'published' or published_at is not null)
);

create trigger hymns_set_updated_at
  before update on public.hymns
  for each row execute function public.set_updated_at();

create trigger hymns_set_published_at
  before insert or update on public.hymns
  for each row execute function public.set_published_at();

create index hymns_published_idx on public.hymns (status, number);
create index hymns_title_idx on public.hymns (title);

alter table public.hymn_categories enable row level security;
alter table public.hymn_categories force row level security;
alter table public.hymns enable row level security;
alter table public.hymns force row level security;

create policy hymn_categories_read on public.hymn_categories
  for select to anon, authenticated using (true);

create policy hymns_public_read on public.hymns
  for select to anon, authenticated
  using (status = 'published' and published_at <= now() and visibility = 'public');

create policy hymns_staff_read on public.hymns
  for select to authenticated using (private.has_permission('hymn:update'));

create policy hymns_staff_insert on public.hymns
  for insert to authenticated
  with check (private.has_permission('hymn:create') and created_by = (select auth.uid()));

create policy hymns_staff_update on public.hymns
  for update to authenticated
  using (private.has_permission('hymn:update'))
  with check (private.has_permission('hymn:update'));

grant select on public.hymn_categories to anon, authenticated;
grant select on public.hymns to anon;
grant select, insert, update, delete on public.hymns to authenticated;
grant all on public.hymn_categories, public.hymns to service_role;

insert into public.hymn_categories (slug, name, sort_order) values
  ('worship', 'Worship', 10),
  ('praise', 'Praise', 20),
  ('communion', 'Communion', 30),
  ('christmas', 'Christmas', 40),
  ('yoruba', 'Yoruba', 50),
  ('other', 'Other', 90)
on conflict (slug) do nothing;
