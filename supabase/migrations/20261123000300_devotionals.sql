-- =============================================================================
-- BETHEL — 0003_devotionals
-- Devotional content, categories, tags, media, revisions, bookmarks.
--
-- Publication authority lives in the database: `status` is the only source of
-- truth, and the cron function promotes scheduled rows in one place.
-- =============================================================================

create table public.devotional_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger devotional_categories_set_updated_at
  before update on public.devotional_categories
  for each row execute function public.set_updated_at();

create table public.devotionals (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  devotional_date date not null,
  category_id uuid references public.devotional_categories (id) on delete set null,
  scripture_reference text,
  scripture_text text,
  excerpt text,
  content_json jsonb not null default '{"type":"doc","content":[]}'::jsonb,
  content_text text not null default '',
  reflection text,
  prayer text,
  application text,
  author_name text,
  author_id uuid references public.profiles (id) on delete set null,
  featured_image_url text,
  audio_url text,
  audio_duration_seconds integer,
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  scheduled_for timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  deleted_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint devotionals_scheduled_needs_time
    check (status <> 'scheduled' or scheduled_for is not null),
  constraint devotionals_published_needs_time
    check (status <> 'published' or published_at is not null)
);

comment on table public.devotionals is
  'One devotional per calendar date in the church timezone (partial unique index). Soft delete only.';
comment on column public.devotionals.content_json is
  'Tiptap/ProseMirror document. Source of truth for rendering; never raw HTML.';

create trigger devotionals_set_updated_at
  before update on public.devotionals
  for each row execute function public.set_updated_at();

-- One live devotional per date. A soft-deleted row frees the date again.
create unique index devotionals_date_unique
  on public.devotionals (devotional_date)
  where deleted_at is null;

create index devotionals_status_published_idx
  on public.devotionals (status, published_at desc);

create index devotionals_scheduled_idx
  on public.devotionals (scheduled_for)
  where status = 'scheduled' and deleted_at is null;

alter table public.devotionals
  add column search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(scripture_reference, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(content_text, '')), 'C')
  ) stored;

create index devotionals_search_idx on public.devotionals using gin (search_vector);

create table public.devotional_tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.devotional_tag_relations (
  devotional_id uuid not null references public.devotionals (id) on delete cascade,
  tag_id uuid not null references public.devotional_tags (id) on delete cascade,
  primary key (devotional_id, tag_id)
);

create index devotional_tag_relations_tag_idx
  on public.devotional_tag_relations (tag_id);

create table public.devotional_media (
  id uuid primary key default gen_random_uuid(),
  devotional_id uuid not null references public.devotionals (id) on delete cascade,
  kind public.media_kind not null,
  url text not null,
  storage_path text,
  license text,
  attribution text,
  allow_download boolean not null default false,
  sort_order integer not null default 100,
  created_at timestamptz not null default now()
);

create index devotional_media_devotional_idx on public.devotional_media (devotional_id);

create table public.devotional_revisions (
  id uuid primary key default gen_random_uuid(),
  devotional_id uuid not null references public.devotionals (id) on delete cascade,
  title text not null,
  excerpt text,
  content_json jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index devotional_revisions_devotional_idx
  on public.devotional_revisions (devotional_id, created_at desc);

create table public.devotional_bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  devotional_id uuid not null references public.devotionals (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, devotional_id)
);

comment on table public.devotional_bookmarks is
  'Owner-only. No staff policy exists or should exist.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.devotional_categories enable row level security;
alter table public.devotional_categories force row level security;
alter table public.devotional_tags enable row level security;
alter table public.devotional_tags force row level security;
alter table public.devotional_tag_relations enable row level security;
alter table public.devotional_tag_relations force row level security;
alter table public.devotional_media enable row level security;
alter table public.devotional_media force row level security;
alter table public.devotionals enable row level security;
alter table public.devotionals force row level security;
alter table public.devotional_revisions enable row level security;
alter table public.devotional_revisions force row level security;
alter table public.devotional_bookmarks enable row level security;
alter table public.devotional_bookmarks force row level security;

create policy devotional_categories_public_read on public.devotional_categories
  for select to anon, authenticated using (is_active = true);

create policy devotional_tags_public_read on public.devotional_tags
  for select to anon, authenticated using (true);

create policy devotional_tag_relations_public_read on public.devotional_tag_relations
  for select to anon, authenticated using (true);

create policy devotional_media_public_read on public.devotional_media
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.devotionals d
      where d.id = devotional_id
        and d.status = 'published'
        and d.deleted_at is null
        and d.published_at <= now()
    )
  );

-- Published and visible to everyone. Drafts are invisible to anon.
create policy devotionals_public_read on public.devotionals
  for select to anon, authenticated
  using (
    deleted_at is null
    and status = 'published'
    and published_at <= now()
    and visibility = 'public'
    and (expires_at is null or expires_at > now())
  );

-- Editors can read everything they are allowed to edit.
create policy devotionals_staff_read on public.devotionals
  for select to authenticated
  using (private.has_permission('devotional:update'));

create policy devotionals_staff_insert on public.devotionals
  for insert to authenticated
  with check (
    private.has_permission('devotional:create')
    and created_by = (select auth.uid())
  );

create policy devotionals_staff_update on public.devotionals
  for update to authenticated
  using (private.has_permission('devotional:update'))
  with check (private.has_permission('devotional:update'));

create policy devotionals_staff_delete on public.devotionals
  for delete to authenticated
  using (private.has_permission('devotional:delete'));

create policy devotional_revisions_staff_read on public.devotional_revisions
  for select to authenticated
  using (private.has_permission('devotional:update'));

create policy devotional_revisions_staff_insert on public.devotional_revisions
  for insert to authenticated
  with check (private.has_permission('devotional:update'));

create policy devotional_bookmarks_own_read on public.devotional_bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);

create policy devotional_bookmarks_own_insert on public.devotional_bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy devotional_bookmarks_own_delete on public.devotional_bookmarks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Publication pipeline
-- ---------------------------------------------------------------------------
create or replace function public.promote_scheduled_devotionals()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  promoted integer;
begin
  update public.devotionals
     set status = 'published',
         published_at = now()
   where status = 'scheduled'
     and deleted_at is null
     and scheduled_for <= now();

  get diagnostics promoted = row_count;

  if promoted > 0 then
    insert into public.audit_logs (actor_id, action, entity_type, diff)
    values (null, 'devotional.publish_scheduled', 'devotional',
            jsonb_build_object('promoted', promoted));
  end if;

  return promoted;
end;
$$;

revoke all on function public.promote_scheduled_devotionals() from public;
grant execute on function public.promote_scheduled_devotionals() to service_role;

-- Schedule every five minutes when pg_cron is available (hosted Supabase).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'promote-scheduled-devotionals',
      '*/5 * * * *',
      $cron$select public.promote_scheduled_devotionals();$cron$
    );
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage bucket for devotional artwork
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('devotional-media', 'devotional-media', true)
on conflict (id) do nothing;

create policy devotional_media_public_read_objects on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'devotional-media');

create policy devotional_media_staff_write_objects on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'devotional-media'
    and private.has_permission('media:upload')
  );

create policy devotional_media_staff_delete_objects on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'devotional-media'
    and private.has_permission('media:delete')
  );

-- ---------------------------------------------------------------------------
-- Audit helper (append-only writes; no client policy exists on audit_logs)
-- ---------------------------------------------------------------------------
create or replace function public.record_audit(
  action text,
  entity_type text,
  entity_id uuid,
  diff jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, diff)
  values ((select auth.uid()), action, entity_type, entity_id, diff);
end;
$$;

revoke all on function public.record_audit(text, text, uuid, jsonb) from public;
grant execute on function public.record_audit(text, text, uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Seed category
-- ---------------------------------------------------------------------------
insert into public.devotional_categories (slug, name, sort_order, is_active) values
  ('adult', 'Adult', 10, true),
  ('teens', 'Teens', 20, true),
  ('children', 'Children', 30, true)
on conflict (slug) do nothing;
