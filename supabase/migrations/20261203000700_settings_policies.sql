-- =============================================================================
-- BETHEL — settings read/write policies and the home layout key
-- The public read policy already exposes church wording; home_sections is
-- non-sensitive layout data and must be readable by the public home page.
-- =============================================================================

create policy app_settings_staff_read on public.app_settings
  for select to authenticated
  using (private.has_permission('settings:read'));

create policy app_settings_staff_write on public.app_settings
  for all to authenticated
  using (private.has_permission('settings:write'))
  with check (private.has_permission('settings:write'));

create policy app_settings_home_sections_read on public.app_settings
  for select to anon, authenticated
  using (key = 'home_sections');
