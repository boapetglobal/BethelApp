# BETHEL — IMPLEMENTATION LOG

Chronological record of work performed, evidence, and decisions. Per §16 and §17 of the specification. Newest entries at the bottom. Test claims require the command and its output — unexecuted tests are never recorded as passed (§33).

---

## 2026-11-23 — Phase 0: Audit, architecture and planning

**Scope:** audit the supplied specification and assets; produce the Phase 0 deliverables; do not build features (§38).

**Inputs inspected**

| Item | Result |
|---|---|
| `G:\BethelApp\The Application Master Plan.txt` | 2,690 lines, UTF-8, complete. Includes an appended mandatory section (lines 2,501–2,690) on the branded splash/loading experience. |
| `G:\BethelApp\aperireLogo.jpg` | 49,212 B, JPEG, **640 × 640**, 96 dpi, flat `#FFFFFF` background at all sampled edges. Full crest with five embedded text elements. Usable for splash; unsuitable for icons 24–48 px. |
| Repository | None. No `.git`, no `package.json`, no database, no CI, no content corpus. |
| Toolchain | Node v26.4.0, npm 11.17.0, Git 2.55.0, Python 3.14.6. `pnpm` not installed. Free space on `G:` ≈ 446 GB. |

**Work performed**
- Read the entire specification including the appended branding section.
- Measured the logo dimensions and corner pixels to confirm background and resolution limits.
- Computed WCAG contrast ratios for all 14 palette values against white, `#F5F7FB` and `#071A35`; identified four tokens unusable as text and two borderline pairs.
- Verified toolchain availability for the specified stack.

**Outputs (created, nothing overwritten)**

```
G:\BethelApp\docs\
├── PHASE_0_REPORT.md       22-section Phase 0 report
├── PROJECT_OVERVIEW.md     one-page orientation + doc map
├── ARCHITECTURE.md         stack, folders, rendering, offline, media, search, payments, CI
├── DATABASE_SCHEMA.md      46 tables, enums, relationships, RLS matrix, migration order
├── SECURITY.md             threat model, auth, RLS strategy, privacy, audit, release gate
├── PERMISSIONS.md          permission catalogue + 10-role matrix + invariants
├── DESIGN_SYSTEM.md        measured tokens, type, components, splash spec, a11y
├── PHASE_ROADMAP.md        Phases 1–10, exit gates, MVP cut line
├── DECISIONS.md            14 ADRs
├── RISK_REGISTER.md        22 risks
├── OPEN_QUESTIONS.md       28 questions with safe defaults
└── IMPLEMENTATION_LOG.md   this file
```

**Measured evidence**

| Check | Command / method | Result |
|---|---|---|
| Logo size | `System.Drawing.Image.FromFile` | 640 × 640 |
| Logo background | `Bitmap.GetPixel` at 9 edge points | `#FFFFFF` at every point |
| Contrast audit | Python WCAG relative-luminance script | `gold` 2.10:1 on white ✘ · `warning` 2.15:1 ✘ · `success` 3.30:1 ⚠ · `teal` 3.74:1 ⚠ · `info` 4.10:1 ⚠ · `text-2` **4.44:1 on `--bg`** ⚠ · all core text pairs pass |
| Toolchain | `node/npm/git/python --version` | present; see inputs table |

**Findings that changed the plan**
1. Freemium contradicts §27 — raised as D-01 with a proposed boundary.
2. No Bible translation named — D-02; Phase 3 blocked until resolved.
3. Offline Bible conflicts with most modern licences — licence flags designed into `bible_versions`.
4. The logo cannot serve as an app icon — D-03, needs an approved text-free mark.
5. Admin CMS scope (20 sidebar sections) is oversized for MVP — reduced to 8 modules.
6. Four palette values fail contrast as text — corrected in the token layer, not by changing the brand.

**Known issues / open items**
- D-01, D-02, D-03, D-04 unanswered (ministry decisions).
- Logo mark does not exist; interim treatment required for Phase 1 icons.
- No content backlog exists yet; 30-day launch gate cannot currently be met.

**Not done (by design)**
- No `git init`, no scaffold, no dependencies installed, no Supabase project, no assets modified. Phase 1 awaits approval (§38).

---

## 2026-11-23 (close-out) — Phase 0: decisions adopted, Bible scope widened

**Ministry instruction:** "I will like to have more Bible versions alongside the KJV and Yoruba, and adopt the decisions in the plan."

**Actions**
- Recorded **D-01 … D-08 as adopted** (ADR-002, ADR-006, ADR-009, ADR-012, ADR-014 marked accepted).
- Widened the Bible scope from a single translation to a **multi-version registry**; added `BIBLE_VERSIONS.md`.
- Added ADR-015 (multi-version roster), ADR-016 (bundled vs proxied storage), ADR-017 (licensed translations are premium).
- Extended `bible_versions` in `DATABASE_SCHEMA.md` with storage mode, provider, premium flag, import integrity and licence-expiry columns.
- Rewrote Phase 3 scope in `PHASE_ROADMAP.md` (2–3 weeks → 3 weeks) and its exit gate.
- Updated `OPEN_QUESTIONS.md` Q1/Q2 (answered) and added Q2a–Q2c (licence procurement).
- Updated `PROJECT_OVERVIEW.md` and `PHASE_0_REPORT.md` §1.3 and §23/24 for consistency.

**Roster adopted (Phase 3)** — Tier A, bundled, free, no licence risk: KJV, ASV, WEB, YLT, BBE, DARBY, DRA, Yoruba 1900. Tier C, proxied, premium, contract required: NIV, NLT, GNT, YCB first; NKJV, ESV, CSB, NASB, AMP, MSG, CEV, NIrV optional.

**Test evidence:** none — documentation-only phase. No code, schema or assets changed. No licence status asserted as fact; all 20 roster entries marked ⬜ unverified pending written terms.

**Open item carried forward:** licence verification for every Tier A text (including the Yoruba source, which must be checked for intact tone marks) and procurement for Tier C. Both are ministry/procurement tasks, not build tasks, and must start in Phase 1 to land before Phase 3.

**Awaiting:** explicit go-ahead to begin Phase 1.

---

## 2026-11-23 — Phase 1: Branding and app foundation

**Scope:** repository, design system, app shell, splash/loaders, auth screens, PWA shell, admin shell, migrations `0001`–`0002`. No content modules (§38).

**Environment note:** Docker is not installed on this machine, so a local Supabase stack cannot run. Migrations are authored and statically validated, **not executed**. Auth forms call real Supabase APIs but were not exercised end-to-end.

**Files created (high level)**
- Config: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc`, `.env.example`, `playwright.config.ts`, `vitest.config.mts`, `.gitignore`, `README.md`
- App: root layout + `globals.css` + `shell.css`; `(public)` (home, bible, prayer, media, events, profile, loading), `(auth)` (login, register, verify, forgot, reset, actions), `(admin)/admin` (layout, dashboard); `auth/confirm` route; `offline`, `not-found`, `robots`, `sitemap`, `manifest`
- Components: 8 UI primitives; brand (logo, splash, loader, theme script/toggle/server, install prompt, SW register, phase placeholder); layout (header, bottom nav, nav rail, mini-player slot); admin sidebar; auth forms
- Lib: `env`, `utils` (church-time helpers), `permissions` (78 codes, 8 staff roles), `home-blocks`, `auth/session`, `supabase/{client,server,middleware}`, `validation/auth`; `proxy.ts`
- Assets: `scripts/brand-assets.ps1` derives transparent crest, 5 icon sizes, maskable icon, favicon, splash JPEG from the untouched original
- Data: `supabase/migrations/20261123000100_init.sql`, `20261123000200_identity_permissions.sql`
- Tests: `tests/design-tokens.test.ts`, `tests/permissions.test.ts`, `tests/foundation.test.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/visual.spec.ts`

**Tests executed (real output)**

| Command | Result |
|---|---|
| `npm run typecheck` | pass, no diagnostics |
| `npm run lint` | pass, 0 errors / 0 warnings |
| `npm test` | 3 files, **27 tests passed** (contrast, permissions↔SQL parity, RLS enable+force on every table, no destructive SQL, timezone boundaries, redirect safety, home blocks) |
| `npm run build` | success, 19 routes, 0 build errors |
| `npx playwright test` | **34 passed** across Pixel 7 (mobile) and 1366×900 (desktop): 10 routes render with zero console errors and zero horizontal overflow, bottom nav clears content, rail/bottom-nav switch at 1024, admin shows the unconfigured state, manifest + SW served, security headers present |
| Visual capture | `test-results/screens/*.png` — light, dark, splash, login, admin, mobile and desktop. Copies committed to `docs/screenshots/`. |

**Not executed (do not claim otherwise)**
- `supabase db reset` / `db lint` — no Docker/Postgres available.
- Sign-up, verification, login, password reset against a live Supabase project.
- Offline navigation under the service worker (SW is served and registered in production; fallback not exercised).
- Lighthouse / performance budgets.
- WCAG audit with real assistive technology (token contrast is machine-checked; screen-reader pass is Phase 10).

**Defects found and fixed during the phase**
1. Desktop header sat behind the fixed nav rail — moved the rail offset to the shell wrapper.
2. Header actions were not right-aligned on desktop after the brand was hidden — `ml-auto`.
3. `Phase N` badges wrapped onto two lines — `whitespace-nowrap`.
4. Logo background removal inverted red/blue channels — fixed to copy BGRA in place.
5. Crest on navy read as a white blob — icons now use a deliberate white plate; splash uses a dedicated 55 KB JPEG badge instead of the 773 KB icon.
6. Header theme toggle was hidden behind the rail (same root cause as 1).

**Known issues carried into Phase 2**
- No text-free mark yet: icons use the crest on a white plate. Legible at ≥192 px; the ribbon text is illegible at 32 px, which is exactly why D-03 exists.
- All routes are dynamic because the layout reads the theme cookie and auth state. Acceptable now; caching strategy is revisited when content lands.
- CSP is not enabled yet (needs nonce + the Tiptap renderer in Phase 2).
- Fonts come from Google at build time; self-hosting is a Phase 10 hardening item.
- `motion` and `react-hook-form` are installed for Phase 2 and are currently unused.

**Deviations recorded (ADR-018/019/020)**
- Splash animation implemented in CSS rather than Motion (no hydration dependency on first paint).
- Service worker hand-written instead of Serwist (fewer moving parts; revisit if routing grows).
- Next 16 `proxy.ts` replaces the deprecated `middleware.ts` convention.

**Awaiting:** approval to begin Phase 2 (devotional CMS + reader).

---

## 2026-11-23 — Phase 2 (in progress): devotional CMS and reader

**Credentials:** `BethelAppKeys.txt` supplied the project URL + anon key. Written to `.env.local` (git-ignored, never printed to the transcript).

**Live connectivity and schema**

| Check | Result |
|---|---|
| `GET /auth/v1/health` | `200`, GoTrue v2.198.0 |
| Database reachability | direct host `db.<ref>.supabase.co` is **IPv6-only** and unreachable here; used the **session pooler** `aws-1-eu-west-1.pooler.supabase.com:5432` (region resolved from the project's IPv6 prefix in the AWS ranges file) |
| `supabase db push` | reported "up to date" and applied nothing (no initialised local project). Replaced with `scripts/apply-migrations.mjs`, which runs each file in a transaction and records the version |
| Migrations `0001`–`0005` | **applied** — 17 tables in `public` |
| `GET /rest/v1/profiles` (anon) | `200` after the grants migration |

**Defects found by real execution (both fixed)**

1. **`permission denied for table devotionals` (42501) for `anon`.** RLS was correct, but tables created by direct SQL lacked Postgres grants — RLS selects rows, it does not grant privileges. Added `0004_grants.sql` with explicit grants and `alter default privileges`.
2. **Published rows stayed hidden.** `published_at` was being set from the application clock while RLS compares it with the database's `now()`; a small skew was enough. Moved the timestamp into the database (`0005_published_at_clock.sql` + `before insert or update` trigger), so visibility uses one clock.
3. Reading body rendered in the UI sans font: `@theme inline` does not emit `--font-serif` as a runtime variable, so `.reading { font-family: var(--font-serif) }` was invalid. Switched to the next/font variables directly.

**Built**
- `0003_devotionals`: devotionals, categories, tags, media, revisions, bookmarks; generated `tsvector`; partial unique index on date; publication constraints; storage bucket + policies; cron promotion function; `record_audit` helper.
- Allow-list content renderer (no HTML injection) at `lib/content/render.tsx`, plus plain-text extraction for search/excerpts.
- Publication maths: `publicationInstant` (Lagos midnight → 23:00 UTC), `isPubliclyVisible`, slugify with diacritic stripping.
- Services: read by date, archive search/pagination, neighbours, admin list/get/save, status transitions, bookmarks.
- Public: `/devotional/[date]` reader (scripture block, body, reflection/prayer/application, prev/next, bookmark), `/devotional` archive with search + year + paging, Home wired to today's real devotional.
- Admin: `/admin/devotionals` list with status filters, `/admin/devotionals/new`, `/admin/devotionals/[id]` with Tiptap editor, scheduling in church time, publish/draft/archive, revision entries.
- `supabase/bootstrap_admin.sql` for the first Super Admin.

**Tests executed**

| Command | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm test` | **44 passed** (17 new: Lagos midnight, date validity, visibility, slugs, schema rejection, renderer XSS) |
| `npm run build` | success — 22 routes incl. `/devotional`, `/devotional/[date]`, `/admin/devotionals*` |
| `npx playwright test` | **34 passed** — plus assertions that `/profile` and `/admin` redirect to `/login?next=…` |

**Verified against the live project**

| Check | Result |
|---|---|
| Migrations | applied, 17 tables, versions recorded |
| anon read of published row | `200`, row visible |
| anon read of draft | hidden (`[]`) |
| Account creation + password login | `200`, token issued, profile auto-created by trigger |
| Super Admin grant + active `admin_users` | resolved by `private.has_permission` |
| Insert as authenticated | `201` (RLS create policy) |
| Publish as authenticated | `204`, then **anon sees the row** |
| Cleanup | `0` devotionals, `0` auth users remaining |

Verification scripts: `scripts/apply-migrations.mjs`, `scripts/verify-phase2.mjs`, `scripts/verify-write-path.mjs`. All run with `DATABASE_URL` supplied at execution time; no credential is committed.

Reader screenshot with real database content: `docs/screenshots/reader-mobile.png`.

**Still not verified**
- Browser-driven CMS save through the UI (the same REST path is verified above, but the form → server action → Tiptap JSON round-trip has not been clicked through with an admin session).
- Cron promotion on a real scheduled row (function exists; `pg_cron` availability on this project is unconfirmed).
- Email delivery for signup verification — Supabase's built-in SMTP returned `429` during the check.

---

## 2026-11-23 — Phase 3 (in progress): Bible reader

**Applied**
- `0006_bible`: `bible_versions` (licence flags, storage mode, premium), shared canonical `bible_books`, `bible_chapters`, `bible_verses` with generated `tsvector`, owner-only `bible_reading_history`. 22 tables live.

**Imported** (public domain, bundled)

| Version | Books | Chapters | Verses |
|---|---|---|---|
| World English Bible (WEB) | 66 | 1,189 | 31,098 |
| King James Version (KJV) | 66 | 1,189 | 31,102 |

**Built**
- `/bible` — translation switcher, Old/New Testament book grid with chapter counts.
- `/bible/[book]` — chapter grid for the selected translation.
- `/bible/[book]/[chapter]` — verse reader with verse numbers, readable serif, scoped font-scale control (persisted), copy chapter, previous/next, attribution footer.
- Book lookup accepts an OSIS code (`jhn`) or a name (`john`).

**Defects found and fixed**
1. Chapter insert interpolated a UUID unquoted → `trailing junk after numeric literal`. Parameterised it.
2. `getBook` accepted only OSIS codes, so `/bible/john/3` returned 404. It now accepts a code or a name, with input validation before the PostgREST filter.

**Verified**
- `/bible`, `/bible/john`, `/bible/john/3?v=kjv`, `/bible/jhn/3?v=web` render real scripture (200, text present).
- Scripture is anon-readable; `bible_reading_history` remains owner-only by policy.
- Screenshots: `docs/screenshots/bible-reader-mobile.png`, `bible-index-mobile.png`.

**Not done (Phase 3 remainder)**
- Reading plans and cross-book navigation.
- The WEB text from this dataset carries inline gloss artefacts (`God " (Elohim). created`) and stray spacing. **Do not ship WEB** until re-imported from a clean source; KJV is clean.
- KJV licence verification for UK distribution (Crown letters patent), and Tier C licensed translations in proxied mode, are procurement items.

**Batch 2 — personal marks and search (same day)**
- `0007_bible_personal`: owner-only `bible_highlights`, `bible_notes`, `bible_bookmarks` (RLS `for all` with `with check`), plus `search_bible(version, query, limit)` RPC scoped to one translation. 25 tables live.
- Reader: per-verse actions (highlight toggle, bookmark, private note, copy). Marks fetched once per chapter and passed down; the verse text stays server-rendered.
- `/bible/search` with word-based results linking straight to the verse.
- Fix during application: `order by rank` inside a SQL function cannot reference a `RETURNS TABLE` column; the ORDER BY now repeats `ts_rank(...)`.
- Verified: reader renders with verse action controls, search returns hits for "living water" in KJV.
- Still not verified: highlight/note/bookmark persistence through a signed-in browser session (actions are written; the signed-in click-through has not been exercised).

---

## 2026-11-23 — Phase 4: prayer journal + requests, and a critical authorisation fix

**Applied:** `0008_prayer` — `prayer_categories`, owner-only `personal_prayer_entries`, `church_prayer_requests` with consent constraints and staff-scoped policies. 28 tables live.

**Built:** `/prayer` with a private journal (create, list, mark answered), a prayer-request form (anonymous, confidential, follow-up, consent), and a list of the submitter's own requests. Works for guests for requests; journal requires an account.

**Verification: `scripts/verify-prayer-rls.mjs`** — an executed deny-suite with throwaway users, not a reasoning exercise. Final result **11/11**:

| Check | Result |
|---|---|
| anon can submit a request | PASS (201) |
| anon cannot read requests / journals | PASS |
| member writes and reads own journal | PASS |
| another member cannot read it | PASS (0 rows) |
| prayer team cannot read journals | PASS (0 rows) |
| prayer team cannot see unassigned requests | PASS (0 rows) |
| prayer team sees the assigned request | PASS (1 row) |
| submitter sees own request; nobody else does | PASS |

### CRITICAL defect found by that suite — fixed in `0009`
`private.has_permission(code text)` compared `p.code = code` inside a SQL function. PostgreSQL resolved the right-hand side to the **column**, so the predicate was `p.code = p.code`: true for *any* permission the caller held. A `prayer_team` user therefore passed `prayer_request:read_all` and saw a confidential, unassigned request — the exact failure the policy was written to prevent.

Fix: reference the argument positionally (`$1`), which cannot collide with a column. After applying, the suite is 11/11 and the unassigned request is invisible to the team.

**Severity note:** this bug affected every `has_permission` policy from Phase 1 onward — editors could have passed publish checks outside their remit. It was latent because no staff account existed until Phase 4 tests created one. The lesson is recorded in ADR-025: permission helpers must be tested against a *negative* case with a real staff user, not only a positive one.

**Still pending:** prayer-team queue UI with status workflow, reminders/archive, rate limiting + Turnstile on the public form, and the same deny-suite run in CI.

---

## 2026-12-03 - Phase 6: Departments, membership and department chat

**Scope:** Ten department pages seeded from the previous static list; members request to join from the app; church admins approve, decline, suspend, restore, remove, and assign leaders; each department has a members-only chat with realtime updates and a polling fallback.

**Files changed:** `app/(public)/departments/*`, `app/(public)/profile/departments/page.tsx`, `app/(admin)/admin/departments/*`, `components/departments/*`, `lib/services/departments.ts`, `lib/permissions.ts`, `components/admin/admin-sidebar.tsx`, `docs/PERMISSIONS.md`.

**Database changes:** `20261203000100_departments.sql` (tables, RLS, RPCs, realtime publication, seed), `20261203000200_department_member_note.sql` (join note visible to approvers). New permissions `department:manage`, `department:approve`, `department:moderate`, granted to `super_admin` and `church_admin`.

**Security changes:** `profiles` remains owner-only. Member names are exposed only through the `security definer` `department_directory()`, `department_detail()` and `department_member_list()` functions, each guarded by membership or approval rights. Chat insert requires an active membership; delete allows the author, a department leader, or a moderator.

**Verification:** `npx tsc --noEmit` passes; `npx vitest run tests/permissions.test.ts` passes 9/9; `scripts/verify-departments-rls.mjs` passes **16/16** (throwaway users, single transaction, full rollback): self-approval blocked, pending members cannot post, outsiders read/delete nothing, approvers can act, profile renames update the chat name snapshot, the church member count is guarded, anon sees the directory but no chat rows. Production checks: `/departments` lists all ten, `/departments/choir` renders, and `/profile/departments` + `/admin/departments` redirect guests to login.

**Remaining issues:** chat messages are plain text (no attachments, edits or reactions); department leaders cannot approve members yet (approval is church-admin only); no notification when a request is approved; chat throttling is a 1.5-second server-side check, not a full rate limiter.

---

## 2026-12-03 - Admin audit: phase placeholders removed, dashboard is live

**Scope:** Every admin surface was checked for stale "Phase" markers and placeholder copy. The sidebar's disabled P3/P8 entries (Reading Plans, Members, Settings) were removed because those pages do not exist; only routable modules are listed. The dashboard now reads real counts and queues instead of showing Phase badges and null values.

**Files changed:** `app/(admin)/admin/page.tsx`, `components/admin/admin-sidebar.tsx`, `components/admin/devotional-form.tsx`, `lib/services/admin-overview.ts`, `supabase/migrations/20261203000400_member_count.sql`.

**Database changes:** `public.member_count()` (SECURITY DEFINER, returns the true count only to roles holding `member:read`, otherwise 0). `profiles` remains owner-only, so a direct count would have shown only the signed-in admin.

**Dashboard now shows:** registered members, published devotionals, sermons, upcoming events; a "Needs attention" queue for department requests, scheduled/draft devotionals, testimonies awaiting review, open prayer requests and event drafts; and the six most recent audit-log actions. Draft badges use the neutral tone instead of the old dashed "phase" style.

**Verification:** `npx tsc --noEmit` passes; no `Phase` string remains in the admin UI; `/admin` still redirects guests to login; RLS suite 16/16 including the member-count guard.

---

## 2026-12-03 - Admin modules: Members, Settings, Reading Plans

**Members (`/admin/members`):** Real directory with search and pagination, built on `admin_member_directory()`/`admin_member_detail()` so `profiles` stays owner-only. Contact fields are returned only to roles holding `member:read_contact`; church admins see "Contact hidden". Detail shows account dates, departments and staff roles. Super admins can grant/revoke roles through SECURITY DEFINER RPCs, which also activate/deactivate the `admin_users` gate and write to the audit log. The last super admin cannot revoke themselves.

**Settings (`/admin/settings`):** Edits the identity line, motto and optional support email, used by the app header, home greeting/footer and the profile help link. A home-layout editor toggles eight real sections (greeting, devotional, announcement, continue, quick actions, explore, church life, watch) via `app_settings.home_sections`; the home page now honours them. Timezone is read-only because the scheduler is deployed with `NEXT_PUBLIC_CHURCH_TIMEZONE`.

**Reading Plans (`/reading-plans` and `/admin/reading-plans`):** New tables `reading_plans`, `reading_plan_days`, `reading_plan_progress` with RLS. Members see published plans with progress bars and mark days complete; progress is owner-only and another member cannot write it. Admins create plans, edit details, add/edit/delete days and publish only when at least one day exists. No plans were seeded — the church writes its own content.

**Verification:** `npx tsc --noEmit` passes; RLS suite **30/30** (member/setting/contact/role/reading-plan boundaries all attacked); settings and reading-plan migrations applied.

**Remaining:** reading-plan days are text references (no embedded reader link); progress has no streaks/reminders; member roles are the eight staff roles only.

---

## 2026-12-03 - Audio testimonies and editable published events

**Audio testimonies:** `testimonies` gained `audio_path`, `audio_duration_seconds` and `audio_mime_type`; `body` is now optional when audio exists, enforced by a content check. Recordings live in the private `testimony-audio` bucket (25 MB cap, audio MIME allow-list). Members record in-browser with MediaRecorder — starting with their name and capped at 3 minutes — or upload a file. Uploads go to `<uid>/…`; playback uses one-hour signed URLs generated server-side only for published rows or reviewers.

**Public and admin surfaces:** the public testimony archive renders players, the review queue plays the recording and shows its length, and the member's status page marks audio submissions. Audio remains invisible until published.

**Event editing:** `/admin/events/[id]` now edits every field of a published event (title, description, category, times, venue, address, online link, registration flag, status), with unpublish and delete actions. Delete asks for confirmation; transitions to published require `event:publish`. Saves and deletions are audited.

**Verification:** `npx tsc --noEmit` passes; database checks confirm audio-only rows insert, over-3-minute rows are rejected, the bucket is private, and all four storage policies exist. Live admin event routes still redirect guests to login.

**Remaining:** audio is capped at 3 minutes (interpreted as a maximum); signed playback links expire after an hour; an abandoned form can leave an uploaded object in storage; no waveform, transcription or editing of a submitted recording.

---

<!-- Template for future entries

## YYYY-MM-DD — Phase N: <title>
**Scope:**
**Files changed:**
**Database changes:**
**Security changes:**
**Tests executed (command → result):**
**Failures found / fixed:**
**Remaining issues:**
**Next:**

-->
