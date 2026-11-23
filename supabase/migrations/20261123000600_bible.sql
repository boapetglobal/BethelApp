-- =============================================================================
-- BETHEL — 0006_bible
-- Multi-version scripture. Canonical book list is shared; chapters and verses
-- are version-scoped, so adding a translation never duplicates book metadata.
--
-- Deviation from DATABASE_SCHEMA.md: `bible_books` is global (Protestant canon)
-- rather than per-version. Recorded as ADR-024; deuterocanonical support will
-- add a `canon` column and a version→book availability table when a Catholic
-- translation is licensed.
-- =============================================================================

create table public.bible_versions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  abbreviation text not null,
  name text not null,
  language_code text not null default 'en',
  storage_mode text not null default 'bundled' check (storage_mode in ('bundled', 'proxied')),
  provider text not null default 'direct' check (provider in ('direct', 'api_bible', 'ebible', 'dbp', 'publisher')),
  provider_ref text,
  copyright text,
  license_holder text,
  license_type text,
  license_url text,
  license_expires_at timestamptz,
  attribution_html text,
  allow_offline boolean not null default true,
  allow_search boolean not null default true,
  allow_copy boolean not null default true,
  allow_download boolean not null default true,
  max_cache_hours integer not null default 0,
  is_premium boolean not null default false,
  is_default boolean not null default false,
  is_active boolean not null default false,
  sort_order integer not null default 100,
  verse_count integer,
  checksum text,
  imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bible_versions_single_default check (not is_default or is_active)
);

create unique index bible_versions_one_default
  on public.bible_versions (is_default) where is_default;

create trigger bible_versions_set_updated_at
  before update on public.bible_versions
  for each row execute function public.set_updated_at();

create table public.bible_books (
  id uuid primary key default gen_random_uuid(),
  osis_code text not null unique,
  name text not null,
  testament text not null check (testament in ('ot', 'nt')),
  canonical_order integer not null unique,
  chapter_count integer not null,
  created_at timestamptz not null default now()
);

create table public.bible_chapters (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.bible_versions (id) on delete cascade,
  book_id uuid not null references public.bible_books (id) on delete cascade,
  number integer not null,
  verse_count integer not null,
  created_at timestamptz not null default now(),
  unique (version_id, book_id, number)
);

create index bible_chapters_book_idx on public.bible_chapters (book_id, number);

create table public.bible_verses (
  id bigserial primary key,
  chapter_id uuid not null references public.bible_chapters (id) on delete cascade,
  number integer not null,
  text text not null,
  search_vector tsvector generated always as (to_tsvector('english', text)) stored,
  unique (chapter_id, number)
);

create index bible_verses_chapter_idx on public.bible_verses (chapter_id, number);
create index bible_verses_search_idx on public.bible_verses using gin (search_vector);

comment on column public.bible_versions.allow_offline is
  'Whether the licence permits storing the text on a device. Consulted by the reader and the offline pack builder.';

-- Reading position, owner-only. Highlights, notes and plans arrive in Phase 3b.
create table public.bible_reading_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_id uuid not null references public.bible_versions (id) on delete cascade,
  book_id uuid not null references public.bible_books (id) on delete cascade,
  chapter integer not null,
  read_at timestamptz not null default now(),
  unique (user_id, version_id, book_id, chapter)
);

alter table public.bible_versions enable row level security;
alter table public.bible_versions force row level security;
alter table public.bible_books enable row level security;
alter table public.bible_books force row level security;
alter table public.bible_chapters enable row level security;
alter table public.bible_chapters force row level security;
alter table public.bible_verses enable row level security;
alter table public.bible_verses force row level security;
alter table public.bible_reading_history enable row level security;
alter table public.bible_reading_history force row level security;

create policy bible_versions_public_read on public.bible_versions
  for select to anon, authenticated using (is_active = true);

create policy bible_books_public_read on public.bible_books
  for select to anon, authenticated using (true);

create policy bible_chapters_public_read on public.bible_chapters
  for select to anon, authenticated using (true);

create policy bible_verses_public_read on public.bible_verses
  for select to anon, authenticated using (true);

create policy bible_history_own_read on public.bible_reading_history
  for select to authenticated using ((select auth.uid()) = user_id);

create policy bible_history_own_write on public.bible_reading_history
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy bible_history_own_update on public.bible_reading_history
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Explicit grants (belt and braces alongside 0004's default privileges).
grant select on public.bible_versions, public.bible_books, public.bible_chapters, public.bible_verses
  to anon, authenticated;
grant select, insert, update, delete on public.bible_reading_history to authenticated;
grant all on public.bible_versions, public.bible_books, public.bible_chapters, public.bible_verses,
  public.bible_reading_history to service_role;
grant usage, select on sequence public.bible_verses_id_seq to authenticated, service_role;
