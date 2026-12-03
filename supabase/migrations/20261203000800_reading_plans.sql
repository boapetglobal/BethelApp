-- =============================================================================
-- BETHEL — reading plans
-- Plans are authored by staff, published only when they have at least one day
-- (enforced in the server action), and tracked per member per day.
-- =============================================================================

create table public.reading_plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 2 and 160),
  description text check (description is null or char_length(description) <= 2000),
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reading_plans_published_needs_time
    check (status <> 'published' or published_at is not null)
);

create trigger reading_plans_set_updated_at
  before update on public.reading_plans
  for each row execute function public.set_updated_at();

create trigger reading_plans_set_published_at
  before insert or update on public.reading_plans
  for each row execute function public.set_published_at();

create table public.reading_plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.reading_plans (id) on delete cascade,
  day_number integer not null check (day_number between 1 and 365),
  title text check (title is null or char_length(title) <= 160),
  reference text not null check (char_length(reference) between 2 and 240),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  unique (plan_id, day_number)
);

create index reading_plan_days_plan_idx
  on public.reading_plan_days (plan_id, day_number);

create table public.reading_plan_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan_id uuid not null references public.reading_plans (id) on delete cascade,
  day_number integer not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, plan_id, day_number)
);

create index reading_plan_progress_plan_idx
  on public.reading_plan_progress (plan_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.reading_plans enable row level security;
alter table public.reading_plans force row level security;
alter table public.reading_plan_days enable row level security;
alter table public.reading_plan_days force row level security;
alter table public.reading_plan_progress enable row level security;
alter table public.reading_plan_progress force row level security;

create policy reading_plans_public_read on public.reading_plans
  for select to anon, authenticated
  using (
    status = 'published'
    and visibility = 'public'
    and published_at <= now()
  );

create policy reading_plans_staff_read on public.reading_plans
  for select to authenticated
  using (
    private.has_permission('bible_plan:read')
    or private.has_permission('bible_plan:create')
    or private.has_permission('bible_plan:update')
  );

create policy reading_plans_staff_insert on public.reading_plans
  for insert to authenticated
  with check (private.has_permission('bible_plan:create'));

create policy reading_plans_staff_update on public.reading_plans
  for update to authenticated
  using (private.has_permission('bible_plan:update'))
  with check (private.has_permission('bible_plan:update'));

create policy reading_plans_staff_delete on public.reading_plans
  for delete to authenticated
  using (private.has_permission('bible_plan:update'));

create policy reading_plan_days_public_read on public.reading_plan_days
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.reading_plans p
      where p.id = reading_plan_days.plan_id
        and p.status = 'published'
        and p.visibility = 'public'
        and p.published_at <= now()
    )
  );

create policy reading_plan_days_staff_read on public.reading_plan_days
  for select to authenticated
  using (
    private.has_permission('bible_plan:read')
    or private.has_permission('bible_plan:create')
    or private.has_permission('bible_plan:update')
  );

create policy reading_plan_days_staff_insert on public.reading_plan_days
  for insert to authenticated
  with check (private.has_permission('bible_plan:update'));

create policy reading_plan_days_staff_update on public.reading_plan_days
  for update to authenticated
  using (private.has_permission('bible_plan:update'))
  with check (private.has_permission('bible_plan:update'));

create policy reading_plan_days_staff_delete on public.reading_plan_days
  for delete to authenticated
  using (private.has_permission('bible_plan:update'));

create policy reading_plan_progress_read_own on public.reading_plan_progress
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy reading_plan_progress_insert_own on public.reading_plan_progress
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy reading_plan_progress_delete_own on public.reading_plan_progress
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Directory with the caller's progress
-- ---------------------------------------------------------------------------
create or replace function public.reading_plan_directory()
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  day_count integer,
  completed_count integer
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    p.id,
    p.slug,
    p.title,
    p.description,
    coalesce((
      select count(*)::int
      from public.reading_plan_days d
      where d.plan_id = p.id
    ), 0) as day_count,
    coalesce((
      select count(*)::int
      from public.reading_plan_progress pr
      where pr.plan_id = p.id
        and pr.user_id = (select auth.uid())
    ), 0) as completed_count
  from public.reading_plans p
  where p.status = 'published'
    and p.visibility = 'public'
    and p.published_at <= now()
  order by p.published_at desc nulls last, p.title;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant select on public.reading_plans to anon, authenticated;
grant select on public.reading_plan_days to anon, authenticated;
grant select, insert, update, delete on public.reading_plans to authenticated;
grant select, insert, update, delete on public.reading_plan_days to authenticated;
grant select, insert, delete on public.reading_plan_progress to authenticated;
grant all on public.reading_plans, public.reading_plan_days, public.reading_plan_progress
  to service_role;

revoke all on function public.reading_plan_directory() from public;
grant execute on function public.reading_plan_directory() to anon, authenticated;
