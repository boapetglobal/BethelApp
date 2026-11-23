-- =============================================================================
-- BETHEL — 0014_deactivate_web
--
-- The World English Bible text imported in Phase 3 came from a dataset that
-- embeds glossary artefacts and broken spacing ("In the beginning , God "
-- (Elohim). created"). It is not fit to show a congregation.
--
-- Deactivating keeps the row and its licence metadata for a clean re-import,
-- and removes it from the reader immediately (RLS + pickVersion filter on
-- is_active). KJV becomes the only active translation and the default.
-- =============================================================================

update public.bible_versions
   set is_active = false,
       is_default = false
 where code = 'web';

update public.bible_versions
   set is_default = true
 where code = 'kjv' and is_active;
