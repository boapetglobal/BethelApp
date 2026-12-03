-- =============================================================================
-- BETHEL — audio testimonies
-- A testimony may now be written, recorded, or both. Audio lives in a private
-- bucket; playback links are signed on the server only for published rows or
-- reviewers, so an unapproved recording cannot be fetched by URL.
-- =============================================================================

alter table public.testimonies
  add column if not exists audio_path text,
  add column if not exists audio_duration_seconds integer,
  add column if not exists audio_mime_type text;

alter table public.testimonies drop constraint if exists testimonies_body_check;
alter table public.testimonies alter column body drop not null;

alter table public.testimonies
  add constraint testimonies_content_check check (
    (body is not null and char_length(body) between 10 and 8000)
    or audio_path is not null
  );

alter table public.testimonies
  add constraint testimonies_audio_check check (
    (audio_path is null and audio_duration_seconds is null and audio_mime_type is null)
    or (
      audio_path is not null
      and audio_duration_seconds between 1 and 180
      and audio_mime_type in (
        'audio/webm',
        'audio/mp4',
        'audio/mpeg',
        'audio/ogg',
        'audio/wav',
        'audio/x-m4a',
        'audio/aac'
      )
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'testimony-audio',
  'testimony-audio',
  false,
  26214400,
  array['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-m4a', 'audio/aac']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy testimony_audio_own_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'testimony-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy testimony_audio_own_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'testimony-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy testimony_audio_reviewer_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'testimony-audio'
    and private.has_permission('testimony:review')
  );

create policy testimony_audio_own_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'testimony-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
