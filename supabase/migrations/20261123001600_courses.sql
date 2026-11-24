-- =============================================================================
-- BETHEL — 0016_courses
-- Discipleship: courses → lessons. Progress per member. Quizzes come later.
-- =============================================================================

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 3 and 200),
  description text check (char_length(description) <= 8000),
  level text not null default 'foundation' check (level in ('foundation', 'growing', 'leadership')),
  status public.content_status not null default 'draft',
  visibility public.content_visibility not null default 'public',
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courses_published_needs_time check (status <> 'published' or published_at is not null)
);

create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function public.set_updated_at();

create trigger courses_set_published_at
  before insert or update on public.courses
  for each row execute function public.set_published_at();

create table public.course_lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position integer not null default 1,
  title text not null check (char_length(title) between 2 and 200),
  body text not null check (char_length(body) between 1 and 20000),
  scripture_reference text,
  created_at timestamptz not null default now(),
  unique (course_id, position)
);

create index course_lessons_course_idx on public.course_lessons (course_id, position);

create table public.user_lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.course_lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.courses enable row level security;
alter table public.courses force row level security;
alter table public.course_lessons enable row level security;
alter table public.course_lessons force row level security;
alter table public.user_lesson_progress enable row level security;
alter table public.user_lesson_progress force row level security;

create policy courses_public_read on public.courses
  for select to anon, authenticated
  using (status = 'published' and published_at <= now() and visibility = 'public');

create policy courses_staff_read on public.courses
  for select to authenticated using (private.has_permission('course:update'));

create policy courses_staff_insert on public.courses
  for insert to authenticated
  with check (private.has_permission('course:create') and created_by = (select auth.uid()));

create policy courses_staff_update on public.courses
  for update to authenticated
  using (private.has_permission('course:update'))
  with check (private.has_permission('course:update'));

create policy lessons_public_read on public.course_lessons
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.courses c
      where c.id = course_id and c.status = 'published' and c.published_at <= now()
    )
  );

create policy lessons_staff_all on public.course_lessons
  for all to authenticated
  using (private.has_permission('course:update'))
  with check (private.has_permission('course:update'));

create policy lesson_progress_own on public.user_lesson_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select on public.courses, public.course_lessons to anon, authenticated;
grant select, insert, update, delete on public.courses, public.course_lessons to authenticated;
grant select, insert, delete on public.user_lesson_progress to authenticated;
grant all on public.courses, public.course_lessons, public.user_lesson_progress to service_role;
