-- =============================================================================
-- BETHEL — 0010_sermons
-- Sermon library with owner-only listening progress.
-- Audio lives in external storage (R2/Stream); only the URL is stored here.
-- =============================================================================

create table public.sermon_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create table public.sermons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 3 and 200),
  speaker text,
  preached_at date,
  category_id uuid references public.sermon_categories (id) on delete set null,
  scripture_reference text,
  description text check (char_length(description) <= 4000),
  thumbnail_url text,
  audio_url text,
  audio_duration_seconds integer,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  is_featured boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sermons_published_needs_time check (status <> 'published' or published_at is not null)
);

create trigger sermons_set_updated_at
  before update on public.sermons
  for each row execute function public.set_updated_at();

-- Same database-clock rule as devotionals (ADR-022).
create trigger sermons_set_published_at
  before insert or update on public.sermons
  for each row execute function public.set_published_at();

create index sermons_published_idx on public.sermons (status, published_at desc);
create index sermons_speaker_idx on public.sermons (speaker);
create index sermons_category_idx on public.sermons (category_id);

create table public.media_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  sermon_id uuid not null references public.sermons (id) on delete cascade,
  position_seconds integer not null default 0 check (position_seconds >= 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, sermon_id)
);

alter table public.sermon_categories enable row level security;
alter table public.sermon_categories force row level security;
alter table public.sermons enable row level security;
alter table public.sermons force row level security;
alter table public.media_progress enable row level security;
alter table public.media_progress force row level security;

create policy sermon_categories_read on public.sermon_categories
  for select to anon, authenticated using (true);

create policy sermons_public_read on public.sermons
  for select to anon, authenticated
  using (
    status = 'published'
    and published_at <= now()
    and visibility = 'public'
  );

create policy sermons_staff_read on public.sermons
  for select to authenticated
  using (private.has_permission('sermon:update'));

create policy sermons_staff_insert on public.sermons
  for insert to authenticated
  with check (
    private.has_permission('sermon:create')
    and created_by = (select auth.uid())
  );

create policy sermons_staff_update on public.sermons
  for update to authenticated
  using (private.has_permission('sermon:update'))
  with check (private.has_permission('sermon:update'));

create policy media_progress_own on public.media_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.sermon_categories to anon, authenticated;
grant select on public.sermons to anon;
grant select, insert, update, delete on public.sermons to authenticated;
grant select, insert, update, delete on public.media_progress to authenticated;
grant all on public.sermon_categories, public.sermons, public.media_progress to service_role;

insert into public.sermon_categories (slug, name, sort_order) values
  ('sunday', 'Sunday service', 10),
  ('bible_study', 'Bible study', 20),
  ('prayer', 'Prayer meeting', 30),
  ('revival', 'Revival', 40),
  ('conference', 'Conference', 50),
  ('youth', 'Youth teaching', 60),
  ('special', 'Special programme', 70)
on conflict (slug) do nothing;
