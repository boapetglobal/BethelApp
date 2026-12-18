-- =============================================================================
-- BETHEL — proxied Bible versions (AMP, MSG, GNV) and deactivate WEB
--
-- Changes:
--   1. Deactivate WEB (World English Bible) — kept inactive for possible reactivation
--   2. Upsert proxied rows for AMP (Amplified), MSG (The Message), GNV
--      (Good News Translation). Tier C licensed, storage_mode='proxied',
--      provider='api_bible'. Text fetched from API.Bible at request time only.
--   3. Keep KJV as default (sort_order=1), YOR at sort_order=20.
--   4. All licence flags set per Tier C, no-storage policy.
-- =============================================================================

-- Step 1: Deactivate WEB
update public.bible_versions
   set is_active = false,
       is_default = false
 where code = 'web';

-- Step 2: Upsert AMP (Amplified Bible) — provider_ref: a81b73293d3080c9-01
insert into public.bible_versions (code, abbreviation, name, language_code, storage_mode, provider, provider_ref, copyright, license_holder, license_type, license_url, attribution_html, allow_offline, allow_search, allow_copy, allow_download, is_premium, sort_order, max_cache_hours, verse_count, checksum)
values ('amp', 'AMP', 'Amplified Bible', 'en', 'proxied', 'api_bible', 'a81b73293d3080c9-01',
  'Amplified Bible Copyright © 2015 by The Lockman Foundation, La Habra, CA 90631 All rights reserved. http://www.lockman.org',
  'The Lockman Foundation', 'copyright',
  'http://www.lockman.org', 'Amplified Bible Copyright © 2015 by The Lockman Foundation, La Habra, CA 90631 All rights reserved. http://www.lockman.org', false, true, false, false, false, 15, 1, null, 'a81b73293d3080c9-01')
on conflict (code) do update set
  attribution_html = excluded.attribution_html,
  copyright = excluded.copyright,
  license_holder = excluded.license_holder,
  license_type = excluded.license_type,
  license_url = excluded.license_url,
  allow_offline = excluded.allow_offline,
  allow_search = excluded.allow_search,
  allow_copy = excluded.allow_copy,
  allow_download = excluded.allow_download,
  is_premium = excluded.is_premium,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  max_cache_hours = excluded.max_cache_hours,
  verse_count = excluded.verse_count,
  checksum = excluded.checksum,
  updated_at = now();

-- Step 3: Upsert MSG (The Message) — provider_ref: 6f11a7de016f942e-01
insert into public.bible_versions (code, abbreviation, name, language_code, storage_mode, provider, provider_ref, copyright, license_holder, license_type, license_url, attribution_html, allow_offline, allow_search, allow_copy, allow_download, is_premium, sort_order, max_cache_hours, verse_count, checksum)
values ('msg', 'MSG', 'The Message', 'en', 'proxied', 'api_bible', '6f11a7de016f942e-01',
  'THE MESSAGE: The Bible in Contemporary Language copyright © 1993, 2002, 2018 by Eugene H. Peterson. All rights reserved. Used by permission of NavPress. Represented by Tyndale House Publishers.',
  'NavPress', 'copyright',
  'https://www.navpress.com', 'THE MESSAGE: The Bible in Contemporary Language copyright © 1993, 2002, 2018 by Eugene H. Peterson. All rights reserved. Used by permission of NavPress. Represented by Tyndale House Publishers.', false, true, false, false, false, 16, 1, null, '6f11a7de016f942e-01')
on conflict (code) do update set
  attribution_html = excluded.attribution_html,
  copyright = excluded.copyright,
  license_holder = excluded.license_holder,
  license_type = excluded.license_type,
  license_url = excluded.license_url,
  allow_offline = excluded.allow_offline,
  allow_search = excluded.allow_search,
  allow_copy = excluded.allow_copy,
  allow_download = excluded.allow_download,
  is_premium = excluded.is_premium,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  max_cache_hours = excluded.max_cache_hours,
  verse_count = excluded.verse_count,
  checksum = excluded.checksum,
  updated_at = now();

-- Step 4: Upsert GNV (Good News Translation / Good News Version) — provider_ref: 61fd76eafa1577c2-02
insert into public.bible_versions (code, abbreviation, name, language_code, storage_mode, provider, provider_ref, copyright, license_holder, license_type, license_url, attribution_html, allow_offline, allow_search, allow_copy, allow_download, is_premium, sort_order, max_cache_hours, verse_count, checksum)
values ('gnv', 'GNV', 'Good News Translation', 'en', 'proxied', 'api_bible', '61fd76eafa1577c2-02',
  'Good News Translation © 1992 American Bible Society. All rights reserved. Bible text from the Good News Translation (GNT) is not to be reproduced in copies or otherwise by any means except as permitted in writing by American Bible Society, 101 North Independence Mall East, Floor 8, Philadelphia, PA 19106-2155 (www.americanbible.org).',
  'American Bible Society', 'copyright',
  'http://www.americanbible.org', 'Good News Translation © 1992 American Bible Society. All rights reserved. Bible text from the Good News Translation (GNT) is not to be reproduced in copies or otherwise by any means except as permitted in writing by American Bible Society, 101 North Independence Mall East, Floor 8, Philadelphia, PA 19106-2155 (www.americanbible.org).', false, true, false, false, false, 17, 1, null, '61fd76eafa1577c2-02')
on conflict (code) do update set
  attribution_html = excluded.attribution_html,
  copyright = excluded.copyright,
  license_holder = excluded.license_holder,
  license_type = excluded.license_type,
  license_url = excluded.license_url,
  allow_offline = excluded.allow_offline,
  allow_search = excluded.allow_search,
  allow_copy = excluded.allow_copy,
  allow_download = excluded.allow_download,
  is_premium = excluded.is_premium,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  max_cache_hours = excluded.max_cache_hours,
  verse_count = excluded.verse_count,
  checksum = excluded.checksum,
  updated_at = now();