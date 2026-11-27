-- =============================================================================
-- BETHEL — 0022_schedule_december
-- Publishes the December booklet on the day, not early:
--   status = 'scheduled', scheduled_for = 00:00 Africa/Lagos on each date.
-- The promotion job runs every five minutes and flips due rows to published.
-- =============================================================================

create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'promote-scheduled-devotionals') then
      perform cron.schedule(
        'promote-scheduled-devotionals',
        '*/5 * * * *',
        'select public.promote_scheduled_devotionals();'
      );
    end if;
  end if;
end;
$$;

update public.devotionals
   set status = 'scheduled',
       scheduled_for = (devotional_date::timestamp) at time zone 'Africa/Lagos',
       published_at = null
 where devotional_date between '2026-12-01' and '2026-12-31'
   and deleted_at is null;
