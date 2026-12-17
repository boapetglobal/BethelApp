-- =============================================================================
-- BETHEL — deactivate ASV (replaced in the roster by Good News Version)
--
-- The ministry asked for the Good News Version (Good News Translation, GNT)
-- in place of the American Standard Version (ASV). GNT is copyright American
-- Bible Society and is a Tier C licensed text (see docs/BIBLE_VERSIONS.md), so
-- it can only be imported once written permission / a licence is on file.
--
-- Until then the ASV is removed from the active picker. The row, chapters and
-- verses are kept (personal highlights/notes remain valid) so it can be
-- re-activated or deleted later.
-- =============================================================================

update public.bible_versions
   set is_active = false,
       is_default = false
 where code = 'asv';
