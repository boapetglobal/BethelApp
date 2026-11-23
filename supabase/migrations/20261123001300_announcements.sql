-- =============================================================================
-- BETHEL — 0013_announcements
-- =============================================================================

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  message text not null check (char_length(message) between 3 and 8000),
  image_url text,
  priority text not null default 'normal' check (priority in ('normal', 'high', 'urgent')),
  audience text not null default 'all' check (audience in ('all', 'members', 'premium')),
  status public.content_status not null default 'draft',
  published_at timestamptz,
  expires_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_published_needs_time check (status <> 'published' or published_at is not null)
);

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

create trigger announcements_set_published_at
  before insert or update on public.announcements
  for each row execute function public.set_published_at();

create index announcements_active_idx
  on public.announcements (status, published_at desc);

alter table public.announcements enable row level security;
alter table public.announcements force row level security;

create policy announcements_public_read on public.announcements
  for select to anon, authenticated
  using (
    status = 'published'
    and published_at <= now()
    and (expires_at is null or expires_at > now())
    and audience = 'all'
  );

create policy announcements_staff_read on public.announcements
  for select to authenticated using (private.has_permission('announcement:update'));

create policy announcements_staff_insert on public.announcements
  for insert to authenticated
  with check (private.has_permission('announcement:create') and created_by = (select auth.uid()));

create policy announcements_staff_update on public.announcements
  for update to authenticated
  using (private.has_permission('announcement:update'))
  with check (private.has_permission('announcement:update'));

grant select on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
