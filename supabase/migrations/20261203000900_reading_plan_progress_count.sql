-- =============================================================================
-- BETHEL — reading plan progress counts only existing days
-- Deleting a day leaves old progress rows behind; they must not inflate the
-- completion count shown to members.
-- =============================================================================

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
      join public.reading_plan_days d
        on d.plan_id = pr.plan_id and d.day_number = pr.day_number
      where pr.plan_id = p.id
        and pr.user_id = (select auth.uid())
    ), 0) as completed_count
  from public.reading_plans p
  where p.status = 'published'
    and p.visibility = 'public'
    and p.published_at <= now()
  order by p.published_at desc nulls last, p.title;
$$;

revoke all on function public.reading_plan_directory() from public;
grant execute on function public.reading_plan_directory() to anon, authenticated;
