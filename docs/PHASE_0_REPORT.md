# BETHEL — PHASE 0 REPORT
**Audit, Architecture and Implementation Plan**

| | |
|---|---|
| **Project** | BETHEL — Christ Mission at Bethel International Ministry |
| **Specification** | `The Application Master Plan.txt` (2,690 lines, v1) |
| **Phase** | Phase 0 — Audit, Architecture and Planning |
| **Status** | Complete — awaiting approval before Phase 1 |
| **Date** | 23 November 2026 |
| **Prepared by** | OpenCode (architect / product design / full-stack / DB / security / QA) |

> Per §38 of the specification, **no application features were built**. This phase produced documentation only. Nothing existing was modified, deleted or overwritten.

---

## 1. PROJECT AUDIT

### 1.1 What exists

`G:\BethelApp\` contains exactly two files:

| File | Size | Type | Verdict |
|---|---|---|---|
| `The Application Master Plan.txt` | 56,422 B | Markdown-flavoured plain text | Complete. Readable UTF-8. Contains a **second specification appended after `END OF MASTER SPECIFICATION`** (lines 2,501–2,690) covering the mandatory logo/loading experience. That block is part of the requirement, not an appendix to ignore. |
| `aperireLogo.jpg` | 49,212 B | JPEG, 640 × 640 px | Full church crest. See §13 for the asset assessment. |

No source code, no `package.json`, no `.git`, no database, no environment configuration, no CI, no design files, no content corpus.

### 1.2 Environment audit (this machine)

| Tool | Version | Note |
|---|---|---|
| Node.js | v26.4.0 | Satisfies Next.js 15/16 and Tailwind v4. |
| npm | 11.17.0 | Use npm workspaces or enable `corepack` if pnpm is preferred. |
| Git | 2.55.0 | Available for version control. |
| Python | 3.14.6 | Available for content/asset tooling. |
| pnpm | not installed | Optional; `corepack enable pnpm` if adopted. |

Workspace volume `G:` has ~446 GB free; the project can live entirely at `G:\BethelApp`.

### 1.3 Audit findings that change the plan

| # | Finding | Impact |
|---|---|---|
| A1 | **Freemium contradicts §27.** §27 states the app "should not require a subscription for basic spiritual content" and that premium is "not part of the MVP unless approved". You have since stated this is a freemium app. | **Resolved (D-01, adopted 23 Nov 2026):** §27's principle is preserved — essentials stay free; only cost-bearing extras are gated. |
| A2 | **No Bible translation is named** anywhere in 2,690 lines. §9 correctly forbids assuming translations are free. | **Resolved:** ministry requires multiple translations alongside KJV and Yoruba. Multi-version registry designed in `BIBLE_VERSIONS.md`; licensing remains a procurement task, not an engineering one. |
| A3 | **Offline Bible vs. licensing conflict.** §25 asks for offline Bible content "subject to licensing"; most modern licensed translations prohibit bulk local storage. | **Resolved by design:** `storage_mode = bundled \| proxied`. Public-domain texts bundle and go offline; licensed texts proxy with a licence-bounded cache and are labelled "Available online". |
| A4 | **The logo cannot survive small sizes.** At 48 px the ribbon text ("AT BETHEL INT'L MINISTRY"), the motto arc and "JESU OLORUKO APERIRE" collapse into noise. It is also a 640 px JPEG on white, with visible compression around the gilt edges. | **Resolved in principle (D-03):** a text-free mark is approved as a direction; the exact artwork is reviewed at the Phase 1 gate before any icon ships. |
| A5 | **Admin CMS is oversized for an MVP.** §20's sidebar is 20 sections; §37's MVP still implies ~16 admin modules. | Recommend an 8-module MVP admin. Content operations, not engineering, is the true bottleneck for a church. |
| A6 | **No content ingestion path defined.** The church will publish devotionals weekly; the plan never says how existing Word/PDF/WhatsApp devotional text enters the CMS. | Add a paste-and-clean import flow + content format decision (D-05). Otherwise staff will fight the editor. |
| A7 | **No Nigerian data-protection framework named.** Prayer requests, testimonies and journals are sensitive personal data under the Nigeria Data Protection Act 2023 (NDPA); GDPR applies to diaspora users. | §23 is strong on security but lacks a legal/compliance section. Added in `SECURITY.md` §9. |
| A8 | **No error monitoring, no staging, no CI, no rate limiting, no abuse protection** on public submission forms. | Supplied in the architecture; low cost, high value. |
| A9 | **"Freemium" + PWA + Paystack + possible app stores** interact in a way that can cost 15–30 % of revenue. | **Resolved (D-04):** PWA-first; no store wrapper at MVP. |
| A10 | Plan has 30 critical rules and 8 execution steps per phase. Excellent discipline; it will only hold if each phase has an explicit **exit criteria** list. | Added to `PHASE_ROADMAP.md`. |

### 1.4 What the plan gets right (keep, do not re-litigate)

- Server-side publication eligibility, not device clock (§8). Correct and frequently botched.
- Personal prayer journals explicitly out of reach of administrators (§10B). This is the single most important privacy boundary in the product.
- No fake production data, no fake "live" streams, no claiming unexecuted tests passed (§§7,17,33).
- Permissions granular rather than role-name checks (§21).
- Provider abstraction for notifications and video (§§17,26).
- Guest access without forced registration (§18, §30).
- Reduced-motion and contrast obligations (§29, §30).

---

## 2. CURRENT REPOSITORY STATUS

```
G:\BethelApp\
├── aperireLogo.jpg                 # source brand asset (original, retained)
├── The Application Master Plan.txt # specification
└── docs\                           # created by Phase 0 (this deliverable)
```

- **Repository:** none. No `.git`.
- **Code:** none.
- **Database:** none.
- **Build system:** none.
- **Dependencies:** none.
- **Risks from existing state:** zero technical debt; the only risk is starting Phase 1 before the decisions in §23 are closed (Bible licence, freemium boundary, logo simplification).

**Recommended action before Phase 1:** `git init`, add `.gitignore` (Node/Next/Supabase/env), commit the plan + logo + docs as the initial commit, then create `main` protection once hosting is connected.

---

## 3. RECOMMENDED ARCHITECTURE

### 3.1 Shape

**One Next.js application, two route trees, one Supabase project.**

```
Next.js 15/16 (App Router, TypeScript, React 19)
├── (public)  member-facing PWA          → installed by members
├── (admin)   CMS dashboard              → browser only, extra auth gate
└── (api)     route handlers + webhooks  → Paystack, notifications, cron
        │
        ├── Supabase Postgres  (RLS on every user table)
        ├── Supabase Auth      (email + optional social later)
        ├── Supabase Storage   (images, PDFs, small audio)   [see §14]
        ├── Supabase Realtime  (live service state, optional)
        └── Supabase Edge Functions / pg_cron (scheduling, push fan-out)
```

Rationale: a separate backend service would duplicate what Supabase already provides, and a separate admin SPA would double the design system and auth surface. The plan explicitly warns against "unnecessarily complicated architectures" (§2.4 rule 22). One app, one schema, one deploy, two role-scoped route trees.

### 3.2 Rendering strategy

| Route | Strategy | Why |
|---|---|---|
| Home, devotional, sermon list, events | Server Components + **ISR / `revalidate` 60 s** | Fast for 3G users, cheap to serve, always fresh enough. |
| Devotional reader | Server Component, `revalidateTag('devotional-<date>')` | CMS publish invalidates precisely. |
| Bible reader | Server Component + **client** for verse selection/highlighting | Chapter is static text; interactions are client-only. |
| Prayer journal, notes, progress, profile | Client Components, authenticated | Private, interactive, must not be cached publicly. |
| Admin CMS | Client Components + **server actions** for mutations | Forms, editor, drag-order. |
| Public content APIs | Route handlers, cacheable with `s-maxage` | For future native clients. |

### 3.3 Data access rules

1. **Browser → Supabase** for RLS-protected, user-owned reads (journal, bookmarks, highlights) and realtime subscriptions.
2. **Browser → server action / route handler → Supabase** for anything privileged: publishing, media URLs, prayer-request assignment, payments, notifications, exports.
3. **`service_role` key never leaves the server.** No `NEXT_PUBLIC_` prefix on it, ever.
4. Every server action begins with an authorisation check that reads the caller's permissions from the database, not from the JWT claims alone.
5. Sensitive reads are wrapped in named service functions (`lib/services/prayer.ts`) so auditing is a matter of grepping one directory.

### 3.4 State & form conventions

- Server state: RSC + TanStack Query only where a client view needs caching/polling (audio "continue listening", notification inbox).
- Forms: React Hook Form + Zod, **one schema per operation shared by client and server**.
- No global client store for church content. Theme, font size, offline pack state are the only client-global concerns (Zustand + persisted).
- URL is the state for filters (dates, categories, search) so views are shareable and back-button-correct.

### 3.5 Deviation from §5 (documented, as required)

| §5 says | Recommendation | Reason |
|---|---|---|
| Supabase Storage for audio | **Cloudflare R2 for audio (zero egress), Supabase Storage for images/PDFs** | A sermon library on Supabase Storage will generate real egress bills. R2's zero-egress model is decisive for African mobile data patterns and diaspora listeners. |
| "External video hosting" | **Cloudflare Stream or Mux (HLS)** | Never store video in Postgres; §11 already says this. |
| Motion | **`motion` (Framer Motion successor)** | Same library, current package name. |
| Tailwind | **Tailwind v4 + shadcn/ui** | shadcn is now Tailwind-v4 native. Pin versions in `package.json`; do not float. |

All other §5 choices are adopted unchanged.

### 3.6 Folder structure

```
G:\BethelApp\
├── app\
│   ├── (public)\
│   │   ├── layout.tsx                 # app shell, bottom nav, theme
│   │   ├── page.tsx                   # Home
│   │   ├── devotional\[date]\page.tsx
│   │   ├── devotional\archive\page.tsx
│   │   ├── bible\[book]\[chapter]\page.tsx
│   │   ├── prayer\page.tsx            # journal + requests (auth-aware)
│   │   ├── media\page.tsx
│   │   ├── media\[slug]\page.tsx
│   │   ├── hymns\page.tsx
│   │   ├── events\page.tsx
│   │   ├── events\[slug]\page.tsx
│   │   ├── announcements\page.tsx
│   │   ├── courses\page.tsx
│   │   ├── course\[slug]\page.tsx
│   │   ├── live\page.tsx
│   │   ├── give\page.tsx              # optional, decision D-06
│   │   └── profile\...                # settings, bookmarks, downloads
│   ├── (auth)\login\ register\ forgot-password\ verify\
│   ├── (admin)\admin\                 # CMS route tree, see §11
│   └── api\                           # webhooks, cron, public JSON
├── components\
│   ├── ui\                            # shadcn primitives
│   ├── bethel\                        # brand components (Splash, Logo, Loader)
│   ├── content\                       # cards, readers, players
│   └── layout\                        # nav, headers, sheets
├── lib\
│   ├── supabase\                      # browser / server / admin clients
│   ├── auth\                          # session, permission guards
│   ├── services\                      # devotionals, bible, prayer, media...
│   ├── validation\                    # zod schemas
│   ├── offline\                       # Dexie stores, pack builder
│   └── utils\
├── supabase\
│   ├── migrations\                    # versioned SQL
│   ├── functions\                     # edge functions
│   └── seed\                          # demo content, clearly marked
├── content\                           # approved church copy, MDX, hymn data
├── public\
│   ├── brand\                         # logo variants, icons, splash
│   └── fonts\
├── docs\                              # this directory
├── tests\                             # unit / integration / e2e
└── .github\workflows\                 # CI
```

### 3.7 Environment variables (names only)

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY          # server only
NEXT_PUBLIC_SITE_URL
PAYSTACK_SECRET_KEY                # server only
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY
PAYSTACK_WEBHOOK_SECRET
R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET
RESEND_API_KEY
ONESIGNAL_APP_ID / ONESIGNAL_REST_API_KEY
NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
SENTRY_DSN
BIBLE_API_KEY                      # provider-dependent, decision D-02
CRON_SECRET
```

Every variable is documented in `.env.example`, and `.env*` is git-ignored except the example.

---

## 4. FOLDER STRUCTURE

See §3.6 above — that is the recommended structure, mapped to the routes in §10/§11. Conventions:

- **Route groups, not folders named after roles.** `(public)` and `(admin)` are layout boundaries, not permission boundaries; permissions are always enforced in code and RLS.
- **`components/ui` is vendor territory** (shadcn). Never edit primitives to satisfy one screen; compose them.
- **`lib/services` is the only place that talks to Supabase for domain reads/writes.** Pages never inline queries — that is how RLS assumptions get bypassed.
- **`docs/` is authoritative.** If the app and the docs disagree during a phase, the phase is not finished.

---

## 5. DATABASE ARCHITECTURE

Full table-by-table plan: **`DATABASE_SCHEMA.md`**. Summary:

- **PostgreSQL via Supabase**, everything in `public` except `auth`/`storage`; helper functions in `private`.
- **~46 tables** across 11 domains: identity & permissions, devotionals, Bible, prayer, media, hymns, events, communication, testimonies, discipleship, system.
- **Conventions:**
  - `id uuid primary key default gen_random_uuid()`
  - `created_at`, `updated_at timestamptz not null default now()` + `set_updated_at()` trigger
  - `published_at`, `scheduled_for` separate from `status` (never infer state from a timestamp alone)
  - `status` enums: `draft | scheduled | published | archived` (plus workflow enums where relevant)
  - soft delete via `deleted_at timestamptz` on content tables; hard delete only for owner-initiated account deletion
  - `author_id` / `updated_by` on all content
  - snake_case, singular table names avoided (plural tables, `_id` FKs)
- **Content body format:** `content_json jsonb` (Tiptap/ProseMirror) + `content_text text` (derived plain text for search) + optional `content_html` cached at publish. Never store raw un-sanitised HTML as the only representation.
- **Search:** generated `tsvector` columns + GIN indexes for devotionals, sermons, hymns, verses.
- **Scheduling:** `scheduled_for timestamptz` + `status='scheduled'`; a `pg_cron` job every 5 minutes promotes rows whose `scheduled_for <= now()` **computed in the configured church timezone** (`app_settings.church_timezone`, default `Africa/Lagos`).
- **Migrations:** `supabase/migrations/YYYYMMDDHHMMSS_description.sql`, committed, never edited after being applied to staging.

### 5.1 Relationship plan (principal edges)

```
auth.users 1─1 profiles
profiles 1─n personal_prayer_entries        (owner only)
profiles 1─n bible_bookmarks / bible_highlights / bible_notes / bible_reading_history
profiles 1─n user_reading_plans 1─n user_reading_progress → reading_plan_days
profiles 1─n user_course_progress → user_lesson_progress → course_lessons
profiles 1─n church_prayer_requests         (submitted_by, nullable for anonymous)
profiles 1─n testimonies
profiles 1─n event_registrations → events
profiles 1─n media_favourites → sermons | hymns
profiles n─n roles  (via user_roles / admin_users)
roles n─n permissions (via role_permissions)
devotionals n─1 devotional_categories
devotionals n─n devotional_tags (via devotional_tag_relations)
reading_plans 1─n reading_plan_days n─n bible_chapters (via day_readings)
bible_versions 1─n bible_books 1─n bible_chapters 1─n bible_verses
sermons 1─n sermon_media ; sermons n─1 sermon_categories ; n─n sermon_tags
events 1─n event_schedules ; 1─n event_registrations
courses 1─n course_modules 1─n course_lessons 1─n quiz_questions 1─n quiz_answers
notification_campaigns 1─n notification_recipients → profiles
audit_logs n─1 profiles (actor, nullable for system)
```

### 5.2 Data ownership map (who may read it)

| Class | Tables | Reader |
|---|---|---|
| **Public content** | devotionals (published), sermons, hymns, events, announcements, courses, testimonies (published), bible_* | Anyone, including `anon` |
| **Owner-only** | personal_prayer_entries, bible_notes, bible_highlights, bookmarks, reading history, progress, notification_preferences, event_registrations (own), downloads | The owning user only |
| **Scoped staff** | church_prayer_requests (assigned/team), testimonies (pre-publication), event_registrations (event admin), media pending review | Holders of the specific permission |
| **Elevated** | profiles (limited fields), audit_logs, admin_users, roles, permissions, app_settings | Super admin / church admin |
| **Never exposed** | payment records, service keys, prayer journal aggregates, raw auth tables | Server only |

### 5.3 Indexing plan (first pass)

- `devotionals (status, published_at desc)`, `devotionals (scheduled_for) where status='scheduled'`, GIN on `search_vector`
- `bible_verses (version_id, book_id, chapter, verse)` unique; GIN on `search_vector`
- `church_prayer_requests (status, created_at desc)`, `(assigned_to)`
- `testimonies (status, created_at desc)`
- `events (starts_at)`, `event_registrations (event_id)`
- `sermons (status, published_at desc)`, GIN `search_vector`
- `audit_logs (created_at desc)`, `(actor_id)`
- BRIN on high-volume append tables (`bible_reading_history`, `notification_logs`, `audit_logs`).

---

## 6. DATABASE RELATIONSHIP PLAN

Covered in §5.1 and expanded in `DATABASE_SCHEMA.md` §3. Two structural decisions worth recording:

1. **Bible text is data, not content.** `bible_versions → books → chapters → verses` with a translation-level licence record (`bible_versions.license_type`, `license_url`, `allow_offline`, `allow_search`, `attribution_text`). Rendering code consults the licence record before offering copy/offline/search. This makes licensing a database fact rather than a comment.
2. **Prayer is two systems, one module.** `personal_prayer_entries` (owner-only, never joined to staff) and `church_prayer_requests` (staff-scoped, supports anonymity by storing `submitted_by` but hiding it from the prayer team). No shared table, no shared view, no shared export. This is deliberate: a single `prayers` table with a `visibility` column is how journals leak.

---

## 7. SECURITY ARCHITECTURE

Full detail: **`SECURITY.md`**. Executive summary:

| Layer | Control |
|---|---|
| **Authentication** | Supabase Auth, email + password, email verification required for private features, PKCE, refresh-token rotation, session expiry configurable, password recovery with single-use tokens. Guests are real sessions (`anon`) with no row access beyond public content. |
| **Authorisation** | RBAC **and** PBAC. Roles are buckets; every server operation asserts a **permission string** (`devotional:publish`) resolved from `role_permissions` at request time. Frontend hiding is cosmetic only. |
| **RLS** | Enabled and **forced** on every table containing user or ministry-sensitive data. Deny by default: tables with no `SELECT` policy return nothing, not everything. Public content uses an explicit `status = 'published'` policy. |
| **Admin surface** | `/admin` behind middleware + per-action permission check + `admin_users` row requirement. Separate session lifetime. Optional IP allow-list later. |
| **Service role** | Only in server-only modules; a lint rule and CI grep fail the build if `service_role` appears in a `"use client"` file or `NEXT_PUBLIC_*`. |
| **Storage** | Private buckets by default; public read only for `brand/` and published media prefixes; signed URLs with short TTL for premium audio; upload MIME + size validation server-side. |
| **Secrets** | Vercel/Supabase env stores. No secrets in the repo. Rotation procedure documented. |
| **Audit** | `audit_logs` append-only (no `UPDATE`/`DELETE` policy for anyone; `super_admin` can read, nobody can edit). Logs: login, publish, delete, permission change, prayer-request access, export, settings change. |
| **Abuse** | Rate limiting on public forms (prayer request, testimony, register, contact), Cloudflare Turnstile on anonymous submissions, honeypot fields, length caps, profanity/spam heuristics on testimonies before review. |
| **Privacy** | NDPA 2023 + GDPR-aligned: lawful basis per purpose, explicit consent for publication, data minimisation (no phone required), export/delete self-service, retention schedule, no journal data in analytics. |
| **Testing** | RLS test suite that runs as `anon`, `member`, `prayer_team`, `admin` and asserts denials, not just successes. |

**Threat model headline:** the highest-value target is not the CMS — it is the **prayer journal and prayer requests**. A church app that leaks "what members are afraid of" is unrecoverable reputationally. Second is **premium entitlement forgery** (client-side payment success), which §27 already forbids and `SECURITY.md` §7 designs against.

---

## 8. RLS POLICY STRATEGY

Full policy matrix: `DATABASE_SCHEMA.md` §5.

### 8.1 Universal rules

1. `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` **and** `FORCE ROW LEVEL SECURITY;` on all user data.
2. Policies are written `to authenticated` or `to anon` explicitly — never left to `public`.
3. **No policy = no access.** Default deny is the absence of a policy, so every table starts locked.
4. Separate policies per command (`select`, `insert`, `update`, `delete`). Never a single `ALL` policy on user data.
5. `update` policies always include `with check`, not just `using` — otherwise a user can reassign `user_id` and hand their row to someone else.
6. Ownership is expressed as `(select auth.uid()) = user_id` and wrapped in `select` to force single evaluation (performance).
7. Staff access is expressed through a `security definer` helper, `private.has_permission('prayer_request:read_assigned')`, so policies stay readable and permission logic lives in one function.
8. Public content policies always include `status = 'published' and deleted_at is null` — never `status <> 'draft'`.
9. `audit_logs`: `select` for `audit:read` only; no `insert` policy for clients (writes happen via `security definer` trigger); no `update`/`delete` policy at all.
10. Every policy is covered by a test that attempts the forbidden action and asserts failure.

### 8.2 Representative policies

```sql
-- Owner-only journal, full CRUD, no staff path
create policy journal_select on personal_prayer_entries
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy journal_update on personal_prayer_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Public devotional: published only, no drafts, no soft-deleted
create policy devotional_public_read on devotionals
  for select to anon, authenticated
  using (status = 'published' and deleted_at is null and published_at <= now());

-- Prayer requests: submitter sees own; prayer team sees assigned only
create policy prayer_request_owner_read on church_prayer_requests
  for select to authenticated
  using ((select auth.uid()) = submitted_by);

create policy prayer_request_team_read on church_prayer_requests
  for select to authenticated
  using (
    private.has_permission('prayer_request:read_assigned')
    and (assigned_to = (select auth.uid()) or private.has_permission('prayer_request:read_all'))
  );
```

### 8.3 Deny-by-default table list

`personal_prayer_entries`, `bible_notes`, `bible_highlights`, `bible_bookmarks`, `bible_reading_history`, `user_reading_progress`, `user_course_progress`, `user_lesson_progress`, `notification_preferences`, `event_registrations`, `media_favourites`, `payment_records`, `audit_logs`, `admin_users`, `roles`, `permissions`, `role_permissions`, `user_roles`, `app_settings`.

### 8.4 Known RLS pitfalls to pre-empt

| Pitfall | Mitigation |
|---|---|
| Recursive policy on `user_roles` (policy queries `user_roles`) | Resolve permissions in a `security definer` function with `search_path` pinned. |
| `auth.uid()` re-evaluated per row | Always wrap in `(select auth.uid())`. |
| Service-role used "just for this one query" in a route handler | Code review rule + CI grep; use a narrow `security definer` RPC instead. |
| Realtime bypassing RLS | Supabase Realtime respects RLS, but **do not** subscribe to whole tables for journals — filter by `user_id` and verify postgres_changes authorisation. |
| Aggregates leaking private data | Analytics views exclude all prayer/journal tables. |

---

## 9. ROLE AND PERMISSION MATRIX

Full matrix with all 120+ permission strings: **`PERMISSIONS.md`**. Summary of the ten roles from §21 and their default capability envelope:

| Role | Devotional | Bible plans | Sermons/Media | Hymns | Prayer req. | Testimonies | Events | Announce. | Notif. | Courses | Users | Settings | Audit |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Super Admin** | full | full | full | full | read/assign | full | full | full | full | full | full | full | read |
| **Church Admin** | full | read | full | full | read/assign | full | full | full | full | full | read (scoped) | read/edit | — |
| **Devotional Editor** | create/edit/schedule/publish | — | media attach | — | — | — | — | — | — | — | — | — | — |
| **Media Admin** | — | — | full | full | — | — | — | — | — | — | — | — | — |
| **Prayer Team** | read | — | — | — | read assigned, update status, follow-up | — | — | — | — | — | — | — | — |
| **Event Admin** | — | — | — | — | — | — | full | — | event campaigns | — | registrations | — | — |
| **Discipleship Admin** | — | read | — | — | — | — | — | — | — | full | progress (aggregate) | — | — |
| **Content Reviewer** | review | — | review | review | — | approve/reject/publish | — | review | — | review | — | — | — |
| **Member** | read | own progress | read | read | submit own | submit own | read/register | read | own prefs | read/own progress | own profile | — | — |
| **Guest** | read published | read published | public only | read | submit (consent) | submit (consent) | read public | read | none | preview | — | — | — |

**Hard invariants (never grantable to any role):**
- Read `personal_prayer_entries` belonging to another user.
- Read `bible_notes` belonging to another user.
- Edit or delete `audit_logs`.
- Grant a permission the actor does not hold (no privilege escalation).
- Activate a role that does not exist in `roles` (no string-typed role checks).

**Implementation notes**
- Permission strings: `<resource>:<action>` with optional scope (`prayer_request:read_assigned`), stored in `permissions.code`, unique.
- `private.has_permission(code text)` is `security definer`, `stable`, `search_path = private, public`, and is the only thing policies call.
- Role→permission mappings are data, seeded by migration, editable only in `Settings → Roles` by Super Admin, with every change written to `audit_logs`.
- Session claims may cache `role` for UI only. **Never** cache the full permission list in the JWT: revocation would lag.

---

## 10. APPLICATION NAVIGATION PLAN

### 10.1 Bottom navigation (§6) — Home · Bible · Prayer · Media · Profile

Retained exactly. It is the right five for this app. Notes:

- **Prayer** is auth-sensitive. Guests must not land on an empty wall: the tab renders the public *Prayer for the Day* + *Submit a prayer request* + a sign-in prompt for the journal. No dead ends.
- **Media** absorbs sermons, video, hymns and live — with internal tabs (`Sermons · Worship · Live`), so the bottom bar stays at five (§6: "do not overcrowd").
- Tab bar respects `env(safe-area-inset-bottom)` and the page shell carries a matching bottom inset. (This is precisely the clipping defect visible in the reference screenshots — content sliding under the tab bar. It is a shell-level rule here, not a per-page fix.)
- Desktop/tablet: bottom bar becomes a left rail ≥ 1024 px; content max-width 720 px for reading, 1200 px for dashboards.

### 10.2 Sitemap

```
Home
├─ Greeting · church identity · Verse of the Day · Prayer for the Day
├─ Today's Devotional → /devotional/[date]
├─ Featured Sermon → /media/[slug]
├─ Upcoming Events → /events/[slug]
├─ Spiritual growth strip (streak, plan, continue listening)  [auth]
└─ Quick actions → Bible, Devotional, Journal, Request, Sermons, Plans, Events, Hymns

Bible
├─ /bible                     books (OT/NT grouped, search, version picker)
├─ /bible/[book]              chapters
├─ /bible/[book]/[chapter]    reader (verse tap → highlight/note/share)
├─ /bible/search
└─ /bible/plans · /bible/plans/[slug] · progress

Prayer
├─ /prayer                    today's prayer + journal preview + request CTA
├─ /prayer/journal · /prayer/journal/[id]      [auth]
├─ /prayer/request · /prayer/requests          [auth optional for submit]
└─ /prayer/answered

Media
├─ /media                     sermons, series, speakers, filters
├─ /media/[slug]              player, notes, transcript, related
├─ /hymns · /hymns/[slug]
├─ /live                      schedule + verified-live player
└─ /media/downloads           [auth, pro]

Profile
├─ /profile                   identity, Go Premium, settings groups
├─ /profile/bookmarks · /profile/downloads · /profile/notes
├─ /profile/progress · /profile/registrations
├─ /profile/settings/{notifications, reading, appearance, privacy, account}
└─ /profile/about · /profile/support · /profile/terms · /profile/privacy

Other public
├─ /onboarding · /login · /register · /forgot-password
├─ /announcements · /announcements/[slug]
├─ /testimonies · /testimonies/submit
├─ /courses · /course/[slug]/[lesson]
└─ /premium (pricing, benefits, restore) · /give (optional)
```

### 10.3 Navigation rules

1. Max depth 3 taps to any content from Home.
2. Every list has loading skeleton, empty state, error state, retry.
3. Back never dead-ends: chapter paging keeps the reader at reading position; archive respects the back stack.
4. No modal for primary navigation. Modals only for confirmations, verse actions, and the audio mini-player.
5. Player is persistent (mini-player above the tab bar) and never covers the tab bar clip zone.
6. Deep links: `/devotional/2026-11-23`, `/bible/john/3`, `/media/[slug]` — shareable, prefetchable, and valid in the PWA.

---

## 11. CMS NAVIGATION PLAN

Recommended MVP sidebar (8 modules, not 20 — §1.3 A5):

```
Overview
Content
  ├─ Devotionals        (list · editor · schedule · archive)
  └─ Reading Plans
Media
  ├─ Sermons
  ├─ Hymns
  └─ Media Assets
People & Care
  ├─ Prayer Requests    (assigned queue)
  └─ Testimonies        (review queue)
Church
  ├─ Events
  └─ Announcements
Communication
  └─ Notifications      (campaigns · templates · delivery log)
Learning
  └─ Courses            (modules · lessons · quizzes)
Users
  ├─ Members
  └─ Staff & Roles
System
  ├─ Settings           (church profile, timezone, branding, homepage order)
  ├─ Audit Logs
  └─ Analytics
```

Deferred to post-MVP: Bible Content (admin), Branches, Departments. They exist in the schema plan but get no UI until approved.

**CMS UX rules**
- Editor-first: `/admin/devotionals/new` is a two-column editor (content + metadata rail), autosaves drafts every 20 s, revision history, preview at device width.
- Scheduling is a first-class action with a visible timezone label (`Africa/Lagos`) — never a bare datetime picker.
- Publish requires a permission, and shows a confirmation with the exact public URL and scheduled time.
- Every destructive action is soft-delete + 30-day recovery, then purge.
- Every module shows real data or an honest empty state (§20). No placeholder numbers.
- Mobile admin is read/approve-only (prayer team and reviewers need it); authoring is desktop.

---

## 12. DESIGN SYSTEM

Full tokens, type scale, component inventory, motion and a11y: **`DESIGN_SYSTEM.md`**.

### 12.1 Token summary (from §3, with measured contrast)

| Token | Value | Measured on white | Verdict |
|---|---|---|---|
| `--navy` | `#071A35` | 17.38:1 | Primary surfaces, headings |
| `--navy-2` | `#102A4C` | 13.6:1 | Elevated dark surfaces |
| `--gold` | `#D4AF37` | **2.10:1** | **Decorative only.** Never text on light. 8.27:1 on navy — safe there. |
| `--royal` | `#2563EB` | 5.17:1 | Primary action, links |
| `--bg` | `#F5F7FB` | — | App background |
| `--teal` | `#0D9488` | 3.74:1 | Growth accents, ≥ 18.66 px bold only |
| `--text` | `#111827` | 17.74:1 | Body |
| `--text-2` | `#64748B` | 4.76:1 / **4.44:1 on `--bg`** | Body on white OK; **use `#5A6879` for secondary on `--bg`** |
| `--border` | `#E2E8F0` | 1.23:1 | Structural only, never a text colour |
| `--success` | `#16A34A` | 3.30:1 | Icons/large text; `#15803D` for small text |
| `--warning` | `#F59E0B` | **2.15:1** | **Never text.** Pair with dark label inside a chip (`#B45309` = 4.68:1). |

Three palette values are unusable as small text and one is borderline on the app background. Fixing this in the token layer now prevents the exact grey-on-white failure visible in the reference app.

Additions required by the plan but missing from §3: dark-mode mapping, elevation, radii, focus ring, chart colours, code/skeleton tokens.

### 12.2 Typography

- **UI:** Inter (variable), self-hosted, `font-display: swap`.
- **Reading (Bible + devotional body):** Literata or Source Serif 4 at 18–19 px / 1.75 on mobile. §29 asks for a readable serif; Literata is designed for exactly this and has a generous x-height for older members.
- **Display:** one serif with personality for church name and page titles only — Cormorant Garamond or EB Garamond. Do **not** let serif leak into buttons or labels.
- Scale: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 38 / 48. Modular ratio ~1.25 with fixed steps; never more than four sizes visible in one viewport.
- Reading mode must honour OS text scaling and an in-app font-size control (4 steps), persisted.

### 12.3 Layout & spacing

4 px base; allowed steps 4/8/12/16/20/24/32/40/48/64. Page gutters 20 px mobile, 32 tablet, fluid ≥ 1024. Card radius 16, control radius 12, pill 999. One shadow tier for floating elements only; borders carry structure. Avoid §3's "excessive card containers": group with whitespace and dividers first, cards only for distinct objects.

### 12.4 Components (must exist before screens)

`Button` (primary/secondary/ghost/danger, 4 sizes, loading, disabled), `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `SegmentedControl`, `Tabs`, `Dialog`, `Sheet`, `Drawer`, `Toast`, `Tooltip`, `Badge`/`Chip`, `Avatar`, `Skeleton`, `EmptyState`, `ErrorState`, `Pagination`, `SearchInput`, `ContentCard`, `DevotionalCard`, `SermonCard`, `EventCard`, `HymnRow`, `VerseText`, `AudioPlayer` + `MiniPlayer`, `ProgressRing`, `ReadingPlanDay`, `NotificationPrefRow`, `PaywallSheet`.

Brand components (mandatory, §2,501+): `BethelSplashScreen`, `BethelLoader` (full/section/inline variants), `BethelLogo` (asset-variant aware), `BethelWordmark`.

### 12.5 Motion

- Durations 120/200/320 ms; easing `cubic-bezier(.2,.8,.2,1)`.
- Page transitions: opacity + 8 px rise, 200 ms. No parallax, no bounce, no shimmer longer than 1.2 s.
- Splash: navy field → logo fade+scale (0.96→1, 600 ms) → single 900 ms gold sheen masked to the logo → wordmark + ministry name + motto staggered 120 ms → transition. Total ≤ 1.8 s, and **only** on cold start, never on route change.
- `prefers-reduced-motion`: static logo, no sheen, no stagger, immediate render. Non-negotiable.

---

## 13. BRANDING IMPLEMENTATION PLAN

### 13.1 Asset assessment of `aperireLogo.jpg`

| Property | Finding | Consequence |
|---|---|---|
| Format/size | JPEG 640×640, 49 KB | Splash/`@2x` OK on phones; **not** enough for a 1024 px App Store icon or print. |
| Background | Pure `#FFFFFF` at all sampled edges | White box on navy splash unless a transparent variant is prepared. White→alpha is straightforward here (clean flat background); halo on the gilt edges must be checked at 2× zoom. |
| Composition | Globe, dove + olive branch, navy ribbon with "AT BETHEL INT'L MINISTRY", open Bible, gold ring, two cross finials, motto arc, "JESU OLORUKO APERIRE", crown flourish | Beautiful at ≥ 160 px. **Unreadable at 24–48 px.** |
| Text inside art | 5 text elements | Fails mandatory app-icon legibility; a text-free mark is required for the icon, notification icon and favicon. |

### 13.2 Variants to produce (Phase 1, after design sign-off)

| Variant | Spec | Source |
|---|---|---|
| `logo-full.{png,webp}` | 1024 px, transparent, original aspect, untouched artwork | Derived from source, source retained |
| `logo-full-white-bg.png` | 1024 px on `#FFFFFF` | For print/email |
| `logo-mark.png` | Text-free: globe + dove + cross + Bible, gold ring optional | **Requires approval** — this is a new mark, and §13 forbids redesign without sign-off |
| `app-icon-1024.png` | Mark on navy `#071A35`, safe area 66 %, no text | Mark |
| `app-icon-adaptive` (foreground/background) | Android adaptive, 108 dp with 72 dp safe zone | Mark |
| `notification-icon` | 96×96 **white-on-transparent** monochrome silhouette, no gradients | Mark, flattened |
| `favicon.ico` / `icon-192/512` | PWA sizes | Mark |
| `logo-mono-{light,dark}.svg` | Single-colour silhouette for constrained contexts | Mark |
| `og-image` | 1200×630, logo + ministry name + motto | Full logo |
| Admin logo | 40 px wordmark + mark | Mark |

**Honest risk:** the mark does not exist yet. Vectorising or redrawing a church crest requires the ministry's approval, and possibly the original designer. Until then, Phase 1 can ship the splash (full logo works there) and use a **cropped globe+dove** treatment only as a temporary placeholder, clearly flagged as interim. Do not present an interim mark as the church's new logo.

### 13.3 Splash implementation

`BethelSplashScreen` as a Client Component mounted once in the `(public)` root layout, gated by a session flag so it plays only on cold start. Navy `#071A35` field, logo fade/scale, gold sheen via masked gradient (CSS, no canvas), then wordmark/ministry/motto. Preload the logo image with `priority`. Respect `prefers-reduced-motion` and `navigator.connection.saveData`. Budget: ≤ 1.8 s, LCP unaffected because the splash is the LCP element and is a single preloaded image.

`BethelLoader` variants: `full` (auth resolution, first admin load), `section` (Bible chapter, media list — never blocks nav), `inline` (buttons, search, form submit). Reuse one component with a `variant` prop; do not duplicate animation code (§2,596).

---

## 14. MEDIA ARCHITECTURE

Full plan: `ARCHITECTURE.md` §7. Summary:

| Asset | Store | Delivery | Access control |
|---|---|---|---|
| Brand assets, OG images | Supabase Storage `public/brand` | CDN | Public |
| Devotional artwork, event flyers, thumbnails | Supabase Storage `public/content` | Next/Image + CDN | Public |
| Sermon **audio** | Cloudflare R2 | Signed URLs, HTTP range requests, 96–128 kbps AAC/HLS for mobile | Public for free sermons; signed + short TTL for premium |
| Video | Cloudflare Stream / Mux (HLS) | Provider player, embed ID stored in DB | Provider signed playback for premium |
| Hymn audio | R2 | Public/signed | Licence-dependent |
| Course PDFs | Supabase Storage `private/course` | Signed URL per enrolled user | Authenticated + enrolled |
| Testimony media | Supabase Storage `private/submissions` | Signed URL | Reviewer + owner until published |
| Downloads (offline) | Client (Cache Storage / IndexedDB / File System Access) | Pack manifest + checksum | Only for entitled content; **never** journal data |

Rules:
- Validate MIME and size **server-side** on upload, not just in the picker.
- Generate variants server-side (Sharp) — never ship a 4 MB JPEG to a 3G phone.
- Never put audio/video bytes in Postgres (§24).
- Deletion is a workflow (`pending_delete → purged after N days`) so a mistaken delete is recoverable.
- Every media row records `license`, `attribution`, `allow_download`.
- Storage quota budget per month is tracked in `app_settings`; sermon growth is the main long-run cost.

---

## 15. PWA ARCHITECTURE

| Concern | Plan |
|---|---|
| Framework | Serwist (Workbox successor) with Next.js; `app/manifest.ts`, generated icons from the mark |
| Install | Custom install prompt after 2 sessions or 1 completion event; iOS instructions sheet (no `beforeinstallprompt` on Safari) |
| Precache | App shell, fonts (`woff2`, subset), brand images, offline page, `/devotional` index |
| Runtime cache | Devotionals: stale-while-revalidate 7 days. Bible chapters: **only if the translation licence allows** (`allow_offline`). Media: no caching, downloads are explicit user action. |
| Private data | Never in a shared HTTP cache. Journal/preferences live in IndexedDB and/or are fetched fresh; all authenticated responses use `Cache-Control: private, no-store`. |
| Offline UX | Persistent indicator, "available offline" badges, storage manager (per-item size, clear all, auto-purge), failed-download recovery |
| Sync | Background Sync for prayer entries created offline; conflict rule = last-write-wins per entry, with server `updated_at` shown to the user |
| Updates | `skipWaiting` only after user accept; in-app "Update available" toast; never force-reload mid-reading |
| Push | See §16. iOS requires installed PWA for web push (16.4+); the UI must say so instead of silently failing |
| Failure modes | Quota exceeded, eviction, unsupported browser, private/incognito — each gets a real message, not a spinner |

**Acceptance:** a user on a 2G connection can open the app, read today's devotional, and open a previously read chapter, with the network disabled.

---

## 16. NOTIFICATION ARCHITECTURE

```
app_settings / notification_campaigns
        │
        ▼
NotificationProvider (interface)
   ├── WebPushProvider   (VAPID, self-hosted, default)
   ├── PushProvider      (OneSignal/FCM, if native wrapper added)
   └── EmailProvider     (Resend, for summaries/fallbacks)
        │
        ▼
notification_logs (append-only)  ← delivery receipts, dedupe keys
```

- Interface: `send({ userIds | audience, template, data, dedupeKey, scheduledFor })`.
- **Dedupe:** unique `(user_id, campaign_id, channel)`; a re-run is a no-op. §14 explicitly forbids duplicate delivery.
- **Scheduling:** `pg_cron` every 5 minutes, timezone-correct daily devotional at the member's chosen hour (default 06:00 Africa/Lagos), stored per user in `notification_preferences`.
- **Preferences:** seven switches, all default **off** except daily devotional (explicit opt-in at onboarding). Quiet hours respected.
- **Honesty:** statuses are `queued | sent | delivered | failed | suppressed`; nothing is labelled "delivered" without a provider receipt (§26).
- **Payload hygiene:** notification text never includes prayer-request content, journal content, or member names beyond the recipient's own. Deep link only.
- **Token hygiene:** subscription endpoints expire; prune 410/404 responses automatically.
- **iOS caveat:** web push requires install; detect and instruct rather than claim a notification was sent.

---

## 17. TESTING STRATEGY

| Layer | Tool | Gate |
|---|---|---|
| Types | `tsc --noEmit` | CI blocks merge |
| Lint | ESLint (next/core-web-vitals, no-floating-promises, jsx-a11y) + Prettier | CI blocks merge |
| Unit | Vitest — date/timezone logic, permission resolution, pack manifests, entitlement checks | ≥ 80 % on `lib/` |
| Component | Testing Library + Vitest | Interactive components |
| E2E | Playwright — guest read, register→verify→journal, submit prayer request, admin publish→appears, paywall→entitlement, offline read | Critical paths, Chromium + one WebKit |
| **RLS** | Playwright/pgTAP hitting Supabase with real JWTs for `anon`/`member`/`prayer_team`/`admin` | **Every table, allow *and* deny** |
| Accessibility | axe-core in Playwright + manual keyboard/screen-reader pass | No serious violations |
| Visual | Playwright screenshots at 360/390/768/1024/1440 | No unreviewed diffs |
| Performance | Lighthouse CI on `/`, `/devotional/[date]`, `/bible/[book]/[chapter]` | Perf ≥ 85 mobile, LCP < 2.5 s on 3G throttle, CLS < 0.1 |
| PWA | Lighthouse PWA + manual offline matrix | Installable, offline devotional works |
| Security | `npm audit` in CI, secret scan, permission matrix test, manual authz checklist per phase | Blocks release |
| Content | Publish-scheduling test with frozen clock across DST-free Lagos and one DST timezone | Correct day boundary |

**Discipline (§33):** results are recorded in `IMPLEMENTATION_LOG.md` with the command that produced them. A phase cannot be marked complete with an unrun or failing test.

**Seed/test data policy:** demo content only in `supabase/seed`, prefixed `[DEMO]`, and the seed script refuses to run when `NODE_ENV=production`.

---

## 18. DEPLOYMENT STRATEGY

```
GitHub (main, protected)
   → GitHub Actions (types, lint, unit, build, RLS, e2e on preview)
   → Vercel Preview  (per PR, seeded staging Supabase branch)
   → Vercel Production (main, after manual approval)
Supabase: staging project + production project (separate keys, separate data)
Cloudflare: DNS, WAF, Turnstile, R2, Stream
```

- **Environments:** local · staging/preview · production. Staging is mandatory before Phase 2 — CMS testing on production data is unacceptable.
- **Migrations:** applied to staging first; production migration runs only with a documented backup (Supabase PITR) and a rollback note.
- **Backups:** Supabase daily + PITR (paid tier). Weekly logical dump to R2, retained 8 weeks. Restore tested once per phase from Phase 2 onward, actually executed and recorded.
- **Monitoring:** Sentry (client + server + edge), Vercel Analytics, Supabase logs; alert on 5xx rate, auth failure spike, cron failure, storage quota 80 %.
- **Domains:** `bethel.<church-domain>` (or a dedicated domain) for the PWA, `admin` path for CMS (single app, path-based, no separate host), `api` only if a native client appears.
- **Headers:** strict CSP with nonces, HSTS, `X-Frame-Options: DENY` on admin, Referrer-Policy, Permissions-Policy (camera/mic denied), `frame-ancestors 'none'` except YouTube on `/live`.
- **Release ritual:** changelog entry → staging verify → production → smoke test (`/`, devotional, login, admin publish) → tag.
- **Rollback:** Vercel instant rollback for code; forward-only migrations plus a compensating migration for schema.

---

## 19. RISKS AND MITIGATIONS

Full register with owners and triggers: **`RISK_REGISTER.md`**. Top ten:

| # | Risk | L | I | Mitigation |
|---|---|---|---|---|
| R1 | **Bible translation licence unsecured** → Phase 3 ships fewer versions than promised | High | Critical | Multi-version roster (ADR-015) means public-domain versions carry Phase 3 regardless; Tier C licensed versions activate only with written terms; begin procurement in Phase 1; `allow_*` flags enforced from day one |
| R2 | Freemium gates content the ministry considers essential → member backlash | Medium | High | Free/paid line adopted (D-01); never gate today's devotional, prayer, Bible reading, or sermon audio; keep WEB free as the modern-English option |
| R3 | Prayer journal / request data exposure | Low | Critical | Owner-only RLS, no staff path for journals, deny tests in CI, no journal data in analytics or notifications |
| R4 | Store wrapper added later breaks Paystack monetisation | Medium | High | D-04 adopted: PWA-first. If store presence is later required, model IAP before pricing launch |
| R5 | Content operations stall → empty app at launch | **High** | High | 8-week content pipeline from Phase 1 (not at the end); import tool; named content owner in the church; launch with 30 days of backlog |
| R6 | Admin CMS scope creep delays MVP | High | Medium | 8-module MVP admin; defer Bible admin, branches, departments |
| R7 | Audio egress cost surprises | Medium | Medium | R2 zero-egress, HLS, bitrate caps, per-user limits on premium downloads |
| R8 | Low-end Android performance (older congregation) | Medium | High | 360 px baseline, 90-day-old Android WebView testing, no heavy animation, font subsetting, image budgets |
| R9 | NDPA/GDPR non-compliance | Medium | High | Consent model, retention policy, DSR flows, privacy notice reviewed before launch |
| R10 | Logo mark redesign disapproval delays Phase 1 | Medium | Medium | Get sign-off in week 1; splash does not depend on the mark |

---

## 20. PHASE-BY-PHASE IMPLEMENTATION ROADMAP

Full detail with deliverables, tests and exit criteria: **`PHASE_ROADMAP.md`**.

| Phase | Scope | Est. | Exit gate |
|---|---|---|---|
| **0** | Audit + architecture + plan | ✅ complete | This report approved |
| **1** | Foundation: repo, design system, app shell, nav, splash/loaders, theme, auth screens, PWA shell | 2 wks | Installable PWA, tokens documented, a11y baseline, Lighthouse ≥ 85 |
| **2** | Devotional: schema, CMS editor, scheduling, reader, archive, search, bookmarks, share, audio hook | 2–3 wks | Editor publishes → appears at correct Lagos day boundary → offline read |
| **3** | Bible: structure, version loader, reader, search, highlights, notes, history, plans, progress | 2–3 wks | Licensed text only; verse actions persist; offline respects licence flags |
| **4** | Prayer: journal, categories, reminders, answered, requests, workflow, privacy | 2 wks | **RLS deny-suite green**; prayer team cannot see journals |
| **5** | Media: sermons, player, video, search, CMS, hymns, favourites, downloads, continue listening | 2–3 wks | Playback across network loss; entitlement checks server-side |
| **6** | Events + communication: events, registration, calendar, announcements, campaigns, live | 2 wks | Reminders fire once; no fake "live" state |
| **7** | Discipleship: courses, modules, lessons, quizzes, progress | 2 wks | Progress persists; quiz scoring server-side |
| **8** | Member features: profiles, preferences, testimonies, personalisation, account delete | 1–2 wks | Export + delete verified end-to-end |
| **9** | Church operations — **deferred until approved** | — | Written approval |
| **10** | Hardening: security, a11y, perf, backup restore drill, monitoring, store/PWA release | 2 wks | Pen-checklist, restore tested, runbook published |

**MVP cut line:** Phases 1–6 + the testimony/profile slice of 8 ≈ **14–16 weeks** of build at sustained pace, excluding content production and store review. Phase 7 (courses) is the first thing to defer if the date is fixed.

Sequence rationale: devotional first because it is the daily habit and the CMS proves the publishing pipeline; Bible second because licensing takes the longest to resolve; prayer before media because privacy architecture must be right before more surfaces ship; media before events because sermons are the highest-value media.

---

## 21. EXTERNAL SERVICES AND ACCOUNTS REQUIRED

| Service | Purpose | Needed by | Cost shape |
|---|---|---|---|
| **Supabase** (Pro) | Postgres, Auth, Storage, Edge Functions | Phase 1 | ~$25/mo; PITR add-on |
| **Vercel** (Pro) | Hosting, previews, cron | Phase 1 | ~$20/mo |
| **GitHub** | Repo + Actions | Phase 1 | Free/team |
| **Domain + DNS** (Cloudflare) | Canonical URL, WAF, Turnstile | Phase 1 | ~$12/yr |
| **Cloudflare R2** | Audio storage | Phase 5 | ~$0.015/GB-mo, no egress |
| **Cloudflare Stream or Mux** | Video | Phase 5 | usage-based |
| **Resend** | Auth + transactional email | Phase 1 (SMTP) | free tier → $20/mo |
| **OneSignal** (or self-hosted web-push) | Push | Phase 6 | free ≤ 10k |
| **Paystack** | Payments, subscriptions, webhooks | Phase 8/at freemium launch | 1.5 % + ₦100 (local); check intl rates |
| **Bible API provider** (e.g. API.Bible / eBible / direct licence) | Translation text | Phase 3 | free–licensed |
| **Sentry** | Error monitoring | Phase 1 | free tier |
| **PostHog or Umami** | Privacy-conscious analytics | Phase 2 | free/self-host |
| **Canvas/asset tool** | Icon + variant generation | Phase 1 | free |
| **NDPC registration** (Nigeria) | Data controller compliance | Before launch | fee, if applicable |
| **Apple Developer / Google Play** | Only if wrapping natively | D-04 | $99/yr + $25 |

**Church-side inputs required (not purchasable):** approved logo files, brand sign-off on the mark, 30 days of devotional backlog, sermon audio archive, hymn list with copyright status, ministry contact details, privacy notice approval, bank/settlement details for Paystack.

---

## 22. ESTIMATED COMPLEXITY AND DEPENDENCIES

| Area | Complexity | Why |
|---|---|---|
| Design system + shell | Medium | Volume of components, not difficulty |
| Devotional + CMS | Medium | Scheduling/timezone correctness and editor UX |
| **Bible** | **High** | Licensing, data volume (~31k verses × N translations), search, copyright-aware rendering |
| Prayer | Medium | Simple CRUD, but the **highest security bar** in the product |
| Media | Medium–High | Player state, offline, egress cost, entitlement |
| Events + notifications | Medium | Timezones, dedupe, delivery honesty |
| Discipleship | Medium | Content model depth, quiz integrity |
| **Admin CMS breadth** | **High** | 16+ modules; mostly repetitive but each needs permissions, audit, empty states |
| Security/RLS | High | Cross-cutting; must be right before Phase 4 ships |
| Offline/PWA | Medium–High | Cache strategy, quota, sync conflicts, iOS limits |
| Payments | Medium | Webhooks, idempotency, entitlement sync, store rules |

**Overall:** moderate-high for a small team; **the binding constraints are not code**. They are (1) Bible licence procurement for the premium tier, (2) consistent church content production, (3) the remaining branding artwork. Engineering can proceed in parallel with all three.

**Critical-path dependencies**

```
Tier C Bible contracts ─────────► Phase 3 premium versions (Tier A unaffected)
D-03 mark artwork ──────────────► Phase 1 icons/PWA install
Paystack account + settlement ──► Phase 8 pricing UI
Content backlog ────────────────► launch readiness (independent of code)
D-01 / D-02 / D-04 ─────────────► ADOPTED — no longer blocking
```

---

## 23. DECISIONS — ADOPTED 23 NOVEMBER 2026

The ministry has adopted these decisions. D-02 was **widened** by the ministry's later instruction (more translations alongside KJV and Yoruba) and is superseded by `ADR-015` / `BIBLE_VERSIONS.md`.

| ID | Decision | Options | Recommendation | Blocks |
|---|---|---|---|---|
| **D-01** | Freemium boundary (§27 conflict) | (a) free-forever core + premium add-ons, (b) everything free, donate instead, (c) premium at launch | **(a)** with a written free/paid line: free = daily devotional, full archive, Bible (public-domain), prayer journal + requests, sermon audio streaming, events, announcements; premium = offline packs, licensed modern translation + audio Bible, full course library, transcripts/study guides, extra downloads. Never gate today's devotional or prayer. | Phase 8, pricing |
| **D-02** | Bible translation | (a) KJV + public-domain Yoruba only, (b) licensed modern English + Yoruba, (c) API with licensing | **ADOPTED + WIDENED:** multi-version registry — all Tier A public-domain texts (KJV, ASV, WEB, YLT, BBE, DARBY, DRA, Yoruba 1900) at Phase 3, plus licensed NIV / NLT / GNT / YCB as contracts land. See `BIBLE_VERSIONS.md` and ADR-015/016/017. | Phase 3 |
| **D-03** | Text-free logo mark | (a) commission/simplify now, (b) interim crop, (c) no mark, full logo everywhere | **(a)**, with interim splash using the full logo | Phase 1 icons |
| **D-04** | Distribution | (a) PWA only, (b) PWA + Capacitor in stores, (c) native | **(a) for MVP.** Stores add IAP rules that conflict with Paystack for digital content; revisit after 1,000 active users | Pricing, payments |
| **D-05** | Content format & import | (a) Tiptap JSON, (b) MDX in repo, (c) plain HTML | **(a)** + paste-from-Word clean-up + `[DEMO]` seed | Phase 2 |
| **D-06** | Giving/offering in app | (a) in scope, (b) link out to existing channel, (c) out of scope | **(c) for MVP**, (b) as a link | Scope |
| **D-07** | Yoruba localisation | (a) full i18n now, (b) English UI + Yoruba scripture/hymns, (c) later | **(b)** now, i18n-ready strings so (a) is a config change | Phase 1 strings |
| **D-08** | Analytics provider | (a) PostHog, (b) Umami self-host, (c) none | **(b)** for privacy posture; PostHog if product analytics needed | Phase 2 |

---

## 24. PHASE 0 DECLARATION

- No application code was written.
- No existing file was modified, moved or deleted.
- No dependencies were installed.
- No database was created.
- Documentation written: `docs/` (13 files: the 12 listed in `PROJECT_OVERVIEW.md` plus `BIBLE_VERSIONS.md`).
- **Decisions D-01 … D-08 adopted by the ministry on 23 November 2026.** D-02 widened to a multi-version Bible registry (ADR-015).
- **Phase 1 has not started** and will begin on the ministry's explicit go-ahead (§38).

**Next action:** confirm "begin Phase 1". Phase 1 scope is defined in `PHASE_ROADMAP.md`; it is unaffected by the Bible roster, which lands in Phase 3.
