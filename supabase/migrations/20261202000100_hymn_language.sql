-- =============================================================================
-- BETHEL — hymn language
-- The same hymn book exists in English and Yoruba, so the same number appears
-- twice. Language is its own axis: it is not a genre and must not be encoded in
-- hymn_categories.
-- =============================================================================

alter table public.hymns
  add column if not exists language text not null default 'en';

alter table public.hymns
  drop constraint if exists hymns_language_check;

alter table public.hymns
  add constraint hymns_language_check check (language in ('en', 'yo'));

create index if not exists hymns_language_idx
  on public.hymns (language, status, number);
