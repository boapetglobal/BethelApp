-- =============================================================================
-- BETHEL — announcements delete policy
--
-- The table granted DELETE to authenticated but had no RLS policy for it, so
-- deletes silently affected zero rows. Admins with `announcement:delete` can
-- now remove announcements.
-- =============================================================================

create policy announcements_staff_delete on public.announcements
  for delete to authenticated
  using (private.has_permission('announcement:delete'));
