-- =============================================================================
-- BETHEL — 0005_published_at_clock
--
-- `published_at` decides public visibility (RLS compares it with now()).
-- Setting it from the application server means two clocks must agree; during
-- Phase 2 verification they did not, and a correctly published row stayed
-- hidden. The database clock is now the single source of truth.
-- =============================================================================

create or replace function public.set_published_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists devotionals_set_published_at on public.devotionals;

create trigger devotionals_set_published_at
  before insert or update on public.devotionals
  for each row execute function public.set_published_at();

comment on function public.set_published_at() is
  'Fills published_at from the database clock when a row becomes published. Keeps visibility checks on one clock.';
