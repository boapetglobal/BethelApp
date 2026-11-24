-- =============================================================================
-- BETHEL — 0017_testimonies
-- Submitted by members, published only after review and explicit consent.
-- =============================================================================

create table public.testimonies (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 3 and 200),
  body text not null check (char_length(body) between 10 and 8000),
  display_name text,
  is_anonymous boolean not null default false,
  consent_to_publish boolean not null default false,
  consent_at timestamptz,
  status public.testimony_status not null default 'submitted',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint testimonies_consent check (consent_to_publish)
);

create trigger testimonies_set_updated_at
  before update on public.testimonies
  for each row execute function public.set_updated_at();

create index testimonies_status_idx on public.testimonies (status, created_at desc);

alter table public.testimonies enable row level security;
alter table public.testimonies force row level security;

create policy testimonies_public_read on public.testimonies
  for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());

create policy testimonies_own_read on public.testimonies
  for select to authenticated using ((select auth.uid()) = submitted_by);

create policy testimonies_insert on public.testimonies
  for insert to authenticated
  with check (consent_to_publish and submitted_by = (select auth.uid()));

create policy testimonies_own_update on public.testimonies
  for update to authenticated
  using ((select auth.uid()) = submitted_by and status = 'submitted')
  with check ((select auth.uid()) = submitted_by);

create policy testimonies_reviewer_read on public.testimonies
  for select to authenticated using (private.has_permission('testimony:review'));

create policy testimonies_reviewer_update on public.testimonies
  for update to authenticated
  using (private.has_permission('testimony:review'))
  with check (private.has_permission('testimony:review'));

grant select on public.testimonies to anon, authenticated;
grant select, insert, update on public.testimonies to authenticated;
grant all on public.testimonies to service_role;
