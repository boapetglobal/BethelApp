-- =============================================================================
-- BETHEL — 0020_strip_leading_verse_numbers
--
-- The eBible HTML importer split on the verse <span> opening tag but kept the
-- number that lives inside it, so text read "1 In the beginning…". The reader
-- already renders its own verse number, so the stored text must not repeat it.
-- Applies to every imported version.
-- =============================================================================

update public.bible_verses
   set text = regexp_replace(text, '^[0-9]{1,3}[[:space:]]+', '')
 where text ~ '^[0-9]{1,3}[[:space:]]+';
