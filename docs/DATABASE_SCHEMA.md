# BETHEL — DATABASE SCHEMA PLAN
PostgreSQL (Supabase) · Phase 0 design · not yet implemented

> This document is the authoritative data model plan. SQL migrations in `supabase/migrations/` will implement it incrementally, phase by phase. Any change to this document requires an entry in `DECISIONS.md`.

---

## 1. Conventions

| Rule | Detail |
|---|---|
| Keys | `id uuid primary key default gen_random_uuid()` |
| Timestamps | `created_at`, `updated_at timestamptz not null default now()`; `set_updated_at()` trigger on every mutable table |
| Timezone | All timestamps stored UTC. Publication rendered in `app_settings.church_timezone` (default `Africa/Lagos`) |
| Publication | `status` enum + `scheduled_for timestamptz null` + `published_at timestamptz null`. Never infer status from a date |
| Soft delete | `deleted_at timestamptz null` on content tables; filtered from all public policies |
| Authorship | `created_by uuid references profiles(id)`, `updated_by uuid` on content tables |
| Naming | plural tables, snake_case, `<entity>_id` foreign keys, enums named `<entity>_<field>_enum` |
| Constraints | FK `on delete restrict` by default; `cascade` only for true composition (lesson → quiz question) |
| Enums | Native PG enums for stable sets; lookup tables for admin-editable sets (categories, tags) |
| Body content | `content_json jsonb` (Tiptap) + `content_text text` (derived) + optional `content_html text` cached at publish |
| Search | `search_vector tsvector generated always as (...) stored` + GIN |
| Sensitive | Marked **S** (user-private) / **T** (staff-scoped) / **E** (elevated) |

---

## 2. Enum catalogue

```sql
content_status     : draft | scheduled | published | archived
content_visibility : public | members | premium | private
prayer_status      : submitted | received | assigned | follow_up | resolved | archived
testimony_status   : draft | submitted | under_review | approved | published | rejected | archived
notif_status       : queued | sent | delivered | failed | suppressed
notif_channel      : web_push | email | in_app
media_kind         : audio | video | image | document
event_reg_status   : pending | confirmed | waitlisted | cancelled | attended
reading_plan_state : active | paused | completed | abandoned
payment_status     : pending | successful | failed | refunded | abandoned
download_state     : queued | downloading | ready | failed | expired
```

Admin-editable sets live in tables instead: `devotional_categories`, `sermon_categories`, `hymn_categories`, `event_categories`, `testimony_categories`, `prayer_categories`, `course_categories`, `media_categories`.

---

## 3. Tables

### 3.1 Identity & permissions (Phase 1)

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id` (= `auth.users.id`, PK), `display_name`, `email`, `phone`, `avatar_url`, `locale`, `timezone`, `is_member`, `onboarded_at`, `last_seen_at`, `deleted_at` | **S** own row read/write; staff read limited fields |
| `user_preferences` | `user_id` PK/FK, `theme`, `font_scale`, `reading_font`, `bible_version_id`, `default_prayer_category_id`, `reduced_data` | **S** owner only |
| `roles` | `id`, `code` unique, `name`, `description`, `is_system` | **E** |
| `permissions` | `id`, `code` unique (`resource:action`), `description` | **E** |
| `role_permissions` | `role_id`, `permission_id` composite PK | **E** |
| `user_roles` | `user_id`, `role_id`, `granted_by`, `granted_at` composite PK | **E**; source of truth for admin access |
| `admin_users` | `user_id` PK, `is_active`, `last_admin_login_at`, `mfa_enforced` | **E**; presence required for `/admin` |

> `profiles` is created by an `auth.users` insert trigger (`handle_new_user`), `security definer`, `search_path` pinned.

### 3.2 Devotionals (Phase 2)

| Table | Key columns |
|---|---|
| `devotionals` | `id`, `slug` unique, `title`, `devotional_date` **unique**, `category_id`, `scripture_reference`, `scripture_text`, `content_json`, `content_text`, `content_html`, `reflection`, `prayer`, `application`, `author_id`, `featured_image_url`, `audio_url`, `audio_duration_seconds`, `status`, `visibility`, `scheduled_for`, `published_at`, `deleted_at`, `created_by`, `updated_by`, `search_vector` |
| `devotional_categories` | `id`, `slug`, `name`, `sort_order` (Adult / Teens / Children / Special) |
| `devotional_tags` | `id`, `slug` unique, `name` |
| `devotional_tag_relations` | `devotional_id`, `tag_id` composite PK |
| `devotional_media` | `id`, `devotional_id`, `kind`, `url`, `storage_path`, `license`, `attribution`, `allow_download` |
| `devotional_revisions` | `id`, `devotional_id`, `content_json`, `created_by`, `created_at`, `note` |

Unique index on `devotional_date` enforces one devotional per date per category — adjust to `(devotional_date, category_id)` if Adult/Teens share a date.

### 3.3 Bible (Phase 3)

| Table | Key columns |
|---|---|
| `bible_versions` | `id`, `code` unique (`kjv`, `niv`, `yo1900`), `abbreviation`, `name`, `language_code`, `script`, `storage_mode` (`bundled`/`proxied`), `provider` (`direct`/`api_bible`/`ebible`/`dbp`/`publisher`), `provider_ref`, `copyright`, `license_holder`, `license_type`, `license_url`, `license_expires_at`, `license_notes`, `attribution_html`, `allow_offline`, `allow_search`, `allow_copy`, `allow_download`, `max_cache_hours`, `is_premium`, `is_default`, `is_active`, `sort_order`, `verse_count`, `checksum`, `imported_at` | Multi-version registry. Behaviour is driven entirely by these flags — never by a hard-coded version code. See `BIBLE_VERSIONS.md` |
| `bible_books` | `id`, `version_id`, `osis_code`, `name`, `testament` (`ot`/`nt`), `canonical_order`, `chapter_count` |
| `bible_chapters` | `id`, `book_id`, `number`, `verse_count` |
| `bible_verses` | `id`, `chapter_id`, `number`, `text`, `search_vector`; unique `(chapter_id, number)` |
| `reading_plans` | `id`, `slug`, `title`, `description`, `duration_days`, `category`, `cover_url`, `visibility`, `status` |
| `reading_plan_days` | `id`, `plan_id`, `day_number`, `title`, `reflection` |
| `reading_plan_day_readings` | `id`, `day_id`, `book_id`, `start_chapter`, `end_chapter`, `start_verse`, `end_verse` |
| `user_reading_plans` | **S** `id`, `user_id`, `plan_id`, `state`, `started_at`, `completed_at`, `current_day` |
| `user_reading_progress` | **S** `id`, `user_id`, `plan_day_id`, `completed_at`, `note` |
| `bible_bookmarks` | **S** `id`, `user_id`, `version_id`, `book_id`, `chapter`, `verse`, `label`, unique `(user_id, version_id, book_id, chapter, verse)` |
| `bible_highlights` | **S** `id`, `user_id`, `version_id`, `book_id`, `chapter`, `verse_start`, `verse_end`, `color`, unique per range |
| `bible_notes` | **S** `id`, `user_id`, `version_id`, `book_id`, `chapter`, `verse`, `body`, `updated_at` |
| `bible_reading_history` | **S** `id`, `user_id`, `version_id`, `book_id`, `chapter`, `read_at` (BRIN index, pruned to 90 days) |

**Licence enforcement is a database fact, not a UI choice.** The reader, search, copy button and offline pack builder all consult `bible_versions.allow_*`. Only `storage_mode = 'bundled'` versions populate `bible_verses`; `proxied` versions are never persisted (see `BIBLE_VERSIONS.md` §2).

**Multi-version by default.** Book/chapter/verse rows are scoped by `version_id`, so the schema scales to any number of translations without a second table. A version may be added or retired by flipping `is_active`, with no code change.

Data volume: 31,102 verses per bundled translation; ~1.3–1.6 MB text. Bulk-load via `COPY`, batched migrations, or a seed script — never row-by-row inserts. Each bundled translation costs storage once, and is cheap; the binding constraint is licensing, not bytes.

### 3.4 Prayer (Phase 4)

| Table | Key columns |
|---|---|
| `personal_prayer_entries` | **S** `id`, `user_id`, `category_id`, `title`, `body`, `prayed_at`, `reminder_at`, `reminder_enabled`, `answered_at`, `answer_note`, `is_archived`, `deleted_at` |
| `prayer_categories` | `id`, `slug`, `name`, `sort_order`, `is_personal` (shared list for journal + requests) |
| `church_prayer_requests` | **T** `id`, `submitted_by` (nullable → anonymous), `title`, `body`, `category_id`, `is_anonymous`, `is_confidential`, `wants_follow_up`, `contact_name`, `contact_email`, `contact_phone`, `consent_given`, `consent_at`, `status`, `assigned_to`, `resolved_at`, `internal_notes`, `deleted_at` |
| `prayer_request_assignments` | **T** `id`, `request_id`, `user_id`, `assigned_by`, `assigned_at` (audit trail if reassigned) |
| `prayer_request_updates` | **T** `id`, `request_id`, `author_id`, `body`, `is_visible_to_submitter`, `created_at` |

**No FK, view, RPC or export joins `personal_prayer_entries` to `church_prayer_requests`.** Any future "pastoral view" requires a new lawful basis, explicit consent capture and a separate approved design (§10B).

### 3.5 Media & hymns (Phase 5)

| Table | Key columns |
|---|---|
| `sermons` | `id`, `slug`, `title`, `speaker`, `preached_at`, `category_id`, `scripture_reference`, `description`, `thumbnail_url`, `duration_seconds`, `transcript_json`, `transcript_text`, `status`, `visibility`, `is_featured`, `scheduled_for`, `published_at`, `search_vector` |
| `sermon_categories` | `id`, `slug`, `name`, `sort_order` |
| `sermon_tags` / `sermon_tag_relations` | tag vocabulary + join |
| `sermon_media` | `id`, `sermon_id`, `kind`, `provider` (`r2`/`stream`/`youtube`), `asset_id`, `url`, `hls_url`, `download_allowed`, `size_bytes`, `license` |
| `media_assets` | `id`, `kind`, `storage_path`, `bucket`, `mime`, `size_bytes`, `width`, `height`, `duration_seconds`, `checksum`, `uploaded_by`, `usage_count` |
| `media_favourites` | **S** `id`, `user_id`, `target_type` (`sermon`/`hymn`), `target_id`, unique `(user_id, target_type, target_id)` |
| `media_progress` | **S** `id`, `user_id`, `target_type`, `target_id`, `position_seconds`, `duration_seconds`, `updated_at` — powers "Continue listening" |
| `downloads` | **S** `id`, `user_id`, `target_type`, `target_id`, `state`, `bytes`, `expires_at`, `device_id` |
| `hymns` | `id`, `slug`, `number`, `title`, `author`, `composer`, `language`, `category_id`, `lyrics`, `scripture_reference`, `copyright_note`, `status`, `search_vector` |
| `hymn_categories` | `id`, `slug`, `name` |
| `hymn_media` | `id`, `hymn_id`, `kind`, `url`, `performer`, `license` |

### 3.6 Events (Phase 6)

| Table | Key columns |
|---|---|
| `events` | `id`, `slug`, `title`, `description_json`, `description_text`, `category_id`, `starts_at`, `ends_at`, `all_day`, `venue`, `address`, `online_url`, `flyer_url`, `registration_required`, `registration_deadline`, `capacity`, `speaker`, `livestream_url`, `contact_email`, `status`, `visibility`, `search_vector` |
| `event_categories` | `id`, `slug`, `name`, `sort_order` |
| `event_schedules` | `id`, `event_id`, `starts_at`, `ends_at`, `item`, `description`, `sort_order` |
| `event_registrations` | **S/T** `id`, `event_id`, `user_id` (nullable), `name`, `email`, `phone`, `guests`, `notes`, `status`, `registered_at`; unique `(event_id, email)` |

Exports (`event_registrations`) require `event:export` permission and write an `audit_logs` row.

### 3.7 Communication (Phase 6)

| Table | Key columns |
|---|---|
| `announcements` | `id`, `slug`, `title`, `message_json`, `message_text`, `image_url`, `category`, `priority` (`normal`/`high`/`urgent`), `audience` (`all`/`members`/`premium`), `publish_at`, `expires_at`, `status`, `created_by` |
| `notification_templates` | `id`, `code` unique, `channel`, `title`, `body`, `deep_link` |
| `notification_campaigns` | `id`, `name`, `template_id`, `audience`, `status`, `scheduled_for`, `sent_at`, `created_by` |
| `notification_recipients` | **S** `id`, `campaign_id`, `user_id`, `status`, `error`, `sent_at`, `read_at`; unique `(campaign_id, user_id)` — the dedupe key |
| `notification_preferences` | **S** `user_id` PK, `daily_devotional`, `daily_verse`, `reading_reminder`, `prayer_reminder`, `sermon`, `event`, `announcements`, `quiet_hours_start`, `quiet_hours_end`, `delivery_hour`, `timezone` |
| `push_subscriptions` | **S** `id`, `user_id`, `endpoint` unique, `p256dh`, `auth`, `user_agent`, `created_at`, `last_success_at`, `failure_count` |
| `notification_logs` | `id`, `user_id`, `channel`, `provider_id`, `event`, `payload_hash`, `created_at` (BRIN) |

### 3.8 Testimonies (Phase 8)

| Table | Key columns |
|---|---|
| `testimonies` | `id`, `slug`, `title`, `body_json`, `body_text`, `category_id`, `submitted_by` (nullable), `display_name`, `is_anonymous`, `consent_to_publish`, `consent_at`, `status`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `published_at` |
| `testimony_categories` | `id`, `slug`, `name` |
| `testimony_media` | `id`, `testimony_id`, `kind`, `storage_path`, `mime`, `duration_seconds` |

### 3.9 Discipleship (Phase 7)

| Table | Key columns |
|---|---|
| `courses` | `id`, `slug`, `title`, `description`, `author_id`, `category_id`, `thumbnail_url`, `level`, `visibility`, `status`, `published_at` |
| `course_categories` | `id`, `slug`, `name` |
| `course_modules` | `id`, `course_id`, `title`, `sort_order` |
| `course_lessons` | `id`, `module_id`, `title`, `sort_order`, `content_json`, `content_text`, `scripture_reference`, `audio_url`, `video_url`, `pdf_url`, `estimated_minutes`, `is_preview` |
| `course_quizzes` | `id`, `lesson_id`, `pass_score`, `max_attempts` |
| `quiz_questions` | `id`, `quiz_id`, `prompt`, `kind` (`single`/`multiple`/`text`), `sort_order` |
| `quiz_answers` | `id`, `question_id`, `label`, `is_correct`, `sort_order` — never selectable by clients; grading is an RPC |
| `user_course_progress` | **S** `id`, `user_id`, `course_id`, `started_at`, `completed_at`, `last_lesson_id` |
| `user_lesson_progress` | **S** `id`, `user_id`, `lesson_id`, `completed_at`, `quiz_score`, `attempts` |

### 3.10 System (Phase 1+)

| Table | Key columns |
|---|---|
| `app_settings` | `key` PK, `value jsonb`, `updated_by`, `updated_at` — church name, timezone, contact, homepage block order, feature flags |
| `home_blocks` | `id`, `block_key`, `title`, `sort_order`, `is_visible`, `config jsonb` — §7J homepage customisation without arbitrary layout destruction |
| `audit_logs` | **E** `id`, `actor_id`, `action`, `entity_type`, `entity_id`, `diff jsonb`, `ip_hash`, `user_agent`, `created_at` (BRIN). Append-only |
| `content_publication_logs` | `id`, `entity_type`, `entity_id`, `from_status`, `to_status`, `actor_id`, `created_at` |
| `payment_records` | `id`, `user_id`, `provider` (`paystack`), `reference` unique, `plan_code`, `amount`, `currency`, `status`, `paid_at`, `period_start`, `period_end`, `raw_payload jsonb` |
| `subscriptions` | `id`, `user_id`, `plan_code`, `status` (`active`/`past_due`/`cancelled`/`expired`), `current_period_end`, `cancel_at_period_end` |
| `plans` | `id`, `code`, `name`, `price_minor`, `currency`, `interval`, `paystack_plan_code`, `features jsonb`, `is_active` |
| `data_subject_requests` | **E** `id`, `user_id`, `kind` (`export`/`delete`), `status`, `requested_at`, `completed_at` |

### 3.11 Deferred — Phase 9 only

`branches`, `church_departments`, `membership_records`, `volunteer_roles`, `pastoral_appointments`. **Not created** until approved (§4D, §19).

---

## 4. Functions, triggers, jobs

| Object | Type | Purpose |
|---|---|---|
| `private.has_permission(code text)` | security definer, stable | Single permission check used by all RLS |
| `private.current_roles()` | security definer | Role list for UI/admin gating |
| `private.is_member()` / `private.is_premium()` | security definer | Content visibility policies |
| `handle_new_user()` | trigger on `auth.users` | Create `profiles` + `user_preferences` + `notification_preferences` |
| `set_updated_at()` | trigger | Standard |
| `write_audit_log()` | trigger helper | Called by admin mutations |
| `promote_scheduled_content()` | pg_cron, every 5 min | `status='scheduled' and scheduled_for <= now()` → `published` + `published_at`; writes publication log |
| `expire_content()` | pg_cron, hourly | `status='published' and expires_at < now()` → `archived` |
| `send_devotional_push()` | pg_cron + edge function | Per-user local hour, dedupe |
| `prune_expired()` | pg_cron, daily | reading history > 90 d, notification_logs > 180 d, expired downloads |
| `grade_quiz(quiz_id, answers jsonb)` | security definer RPC | Server-side scoring; answers never exposed |
| `export_my_data()` | security definer RPC | NDPA/GDPR export, JSON bundle, excludes nothing owned by the caller |
| `delete_my_account()` | security definer RPC | Soft-delete profile, purge private rows, retain lawful records anonymised |

**Search vectors**

```sql
alter table devotionals
  add column search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(scripture_reference,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(content_text,'')), 'C')
  ) stored;
create index devotionals_search_idx on devotionals using gin (search_vector);
```

Yoruba content should not be stemmed with the `english` config — use `simple` for those rows/columns (per-language commentary in `content_text_lang`).

---

## 5. RLS matrix

`✔` = allowed by policy · `—` = no policy (deny) · `own` = row ownership required · `perm` = specific permission required

| Table | anon | member | prayer_team | editor | admin | super_admin |
|---|---|---|---|---|---|---|
| `profiles` | — | own R/W | own | own | all read (limited cols) | all |
| `devotionals` (published) | ✔ read | ✔ read | ✔ | perm write | ✔ | ✔ |
| `devotionals` (draft/scheduled) | — | — | — | perm | ✔ | ✔ |
| `bible_verses` | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `bible_notes` / `highlights` / `bookmarks` | — | own | own | own | own | own |
| `personal_prayer_entries` | — | **own only** | **own only** | own | own | own |
| `church_prayer_requests` | insert (consented) | own read + insert | read assigned, update status | — | read all | read all |
| `testimonies` (published) | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `testimonies` (submitted) | insert | own read | — | review perm | ✔ | ✔ |
| `sermons` (published) | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `media_progress` / `favourites` / `downloads` | — | own | own | own | own | own |
| `events` (published) | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `event_registrations` | — | own R/W | own | perm | perm | ✔ |
| `announcements` (published) | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `notification_*` | — | own prefs | own | own | campaigns perm | ✔ |
| `courses` (published) | ✔ read | ✔ | ✔ | ✔ | ✔ | ✔ |
| `quiz_answers` | — | — | — | — | perm | ✔ |
| `user_*_progress` | — | own | own | own | own | own |
| `audit_logs` | — | — | — | — | read perm | read perm; no write |
| `roles` / `permissions` / `*_roles` | — | — | — | — | read | perm write |
| `payment_records` / `subscriptions` | — | own read | own | own | own | all |
| `app_settings` | — | read public subset via view | — | — | perm | perm |
| `home_blocks` | ✔ read visible | ✔ | ✔ | ✔ | perm | ✔ |

**Every row above gets a deny test.** A policy that is never tested against a forbidden actor is not verified.

---

## 6. Migration order

```
0001 extensions, enums, private schema, helper functions
0002 profiles, preferences, roles, permissions, user_roles, admin_users, triggers
0003 devotionals + categories + tags + media + revisions
0004 bible versions/books/chapters/verses + user bible tables
0005 prayer categories, journal, requests, assignments, updates
0006 sermons, media assets, favourites, progress, downloads
0007 hymns
0008 events + registrations
0009 announcements, notification tables
0010 testimonies
0011 courses, modules, lessons, quizzes, progress
0012 system: app_settings, home_blocks, audit, publication logs
0013 payments, plans, subscriptions (D-01 adopted — Phase 8)
0014 RLS policies (per domain, same PR as its tables)
0015 cron jobs
```

Rules: one domain per migration; RLS lands **with** its tables, never "later"; no edit to an applied migration; every migration has a documented rollback note.

---

## 7. Volume & cost expectations

| Data | Size | Note |
|---|---|---|
| Bible, 2 translations | ~4 MB text | Trivial; queries dominate, not storage |
| Devotionals, 5 years | ~1,800 rows, ~15 MB | Includes artwork URLs, not artwork |
| Sermons, 3 years weekly | ~150 rows + audio in R2 | Audio is the real cost: 40 MB/sermon → ~6 GB |
| Journals | small | Highest sensitivity, lowest volume |
| Audit logs | grows | BRIN + 2-year retention, then archive to R2 |
| Storage | images + audio + PDFs | Track in `app_settings`; alert at 80 % |
