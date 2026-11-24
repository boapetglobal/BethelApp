-- verse_count must reflect stored rows, not parsed rows (WEB included extra canonical books).
update public.bible_versions v
   set verse_count = (select count(*) from public.bible_verses bv join public.bible_chapters c on c.id = bv.chapter_id where c.version_id = v.id);
