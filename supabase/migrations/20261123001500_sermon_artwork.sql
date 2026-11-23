-- =============================================================================
-- BETHEL — 0015_sermon_artwork
-- Small images only. Sermon audio stays in external storage (R2/Stream); it is
-- too large for this bucket and would incur egress costs.
-- =============================================================================

insert into storage.buckets (id, name, public)
values ('sermon-art', 'sermon-art', true)
on conflict (id) do nothing;

create policy sermon_art_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'sermon-art');

create policy sermon_art_staff_write on storage.objects
  for insert to authenticated
  with check (bucket_id = 'sermon-art' and private.has_permission('media:upload'));

create policy sermon_art_staff_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'sermon-art' and private.has_permission('media:delete'));
