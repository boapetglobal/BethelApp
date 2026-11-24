-- verse_count must reflect stored rows, not parsed rows.
update public.bible_versions as v
   set verse_count = (
     select count(*) from public.bible_verses bv
     join public.bible_chapters c on c.id = bv.chapter_id
     where c.version_id = v.id
   );
