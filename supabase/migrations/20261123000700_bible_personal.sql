-- =============================================================================
-- BETHEL — 0007_bible_personal
-- Owner-only verse highlights, notes and bookmarks, plus a search RPC that
-- scopes results to one translation.
-- =============================================================================

create table public.bible_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_id uuid not null references public.bible_versions (id) on delete cascade,
  book_id uuid not null references public.bible_books (id) on delete cascade,
  chapter integer not null,
  verse integer not null,
  color text not null default 'gold' check (color in ('gold', 'green', 'blue', 'rose')),
  created_at timestamptz not null default now(),
  unique (user_id, version_id, book_id, chapter, verse)
);

create table public.bible_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_id uuid not null references public.bible_versions (id) on delete cascade,
  book_id uuid not null references public.bible_books (id) on delete cascade,
  chapter integer not null,
  verse integer not null,
  body text not null check (char_length(body) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, version_id, book_id, chapter, verse)
);

create trigger bible_notes_set_updated_at
  before update on public.bible_notes
  for each row execute function public.set_updated_at();

create table public.bible_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  version_id uuid not null references public.bible_versions (id) on delete cascade,
  book_id uuid not null references public.bible_books (id) on delete cascade,
  chapter integer not null,
  verse integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, version_id, book_id, chapter, verse)
);

alter table public.bible_highlights enable row level security;
alter table public.bible_highlights force row level security;
alter table public.bible_notes enable row level security;
alter table public.bible_notes force row level security;
alter table public.bible_bookmarks enable row level security;
alter table public.bible_bookmarks force row level security;

create policy highlights_own on public.bible_highlights
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy notes_own on public.bible_notes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy bookmarks_own on public.bible_bookmarks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.bible_highlights, public.bible_notes, public.bible_bookmarks
  to authenticated;
grant all on public.bible_highlights, public.bible_notes, public.bible_bookmarks to service_role;

-- Search scoped to a translation. Scripture text is public, so anon may call it.
create or replace function public.search_bible(p_version uuid, p_query text, p_limit integer default 25)
returns table (
  osis_code text,
  book_name text,
  chapter integer,
  verse integer,
  verse_text text,
  rank real
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select b.osis_code, b.name, c.number, v.number, v.text,
         ts_rank(v.search_vector, q.query)::real
  from public.bible_verses v
  join public.bible_chapters c on c.id = v.chapter_id
  join public.bible_books b on b.id = c.book_id
  cross join lateral websearch_to_tsquery('english', p_query) as q(query)
  where c.version_id = p_version
    and coalesce(trim(p_query), '') <> ''
    and v.search_vector @@ q.query
  order by ts_rank(v.search_vector, q.query) desc, b.canonical_order, c.number, v.number
  limit least(greatest(coalesce(p_limit, 25), 1), 50);
$$;

revoke all on function public.search_bible(uuid, text, integer) from public;
grant execute on function public.search_bible(uuid, text, integer) to anon, authenticated, service_role;
