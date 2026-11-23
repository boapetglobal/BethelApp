# BETHEL — PHASE ROADMAP

Each phase follows the §36 protocol: **Review → Plan → Implement → Test → Fix → Document → Report → Wait**.

An estimate is a build estimate for one competent developer with AI assistance, **excluding** content production, ministry review time and store review. Treat ±30 % as normal.

---

## Phase 0 — Audit, architecture, planning ✅ COMPLETE
**Deliverables:** repository audit, architecture, database plan, security plan, permission matrix, RLS strategy, design system, navigation plans, media/PWA/notification plans, testing/deployment plans, risk register, this roadmap.
**Exit gate:** approval of `PHASE_0_REPORT.md` and decisions D-01…D-04 (**all adopted 23 Nov 2026**).

---

## Phase 1 — Branding and app foundation ✅ COMPLETE (23 Nov 2026)
**Build**
- Repo init, ESLint/Prettier/tsc strict, CI skeleton, `.env.example`
- Supabase project + local stack, migration `0001–0002`
- Design tokens (light/dark), fonts (Inter + Literata + display serif), Tailwind v4 theme
- App shell: header, bottom nav (safe-area correct), nav rail ≥ 1024, mini-player slot
- Components: primitives + brand (Splash, Loader ×3, Logo variants)
- Splash/loading experience per §2,501 including reduced-motion
- Home framework with real CMS-driven blocks and honest empty states
- Auth screens: register, verify, login, forgot/reset
- PWA shell: manifest, icons, offline page, install prompt
- Admin shell: layout, sidebar, auth gate, empty Overview
- `app_settings`, `home_blocks`, `audit_logs`, roles/permissions seeded

**Tests:** tsc, lint, unit (theme, permissions), axe on gallery, Lighthouse on `/`, PWA installability, RLS for profiles/preferences.
**Exit gate:** installable PWA; tokens documented; splash ≤ 1.8 s and reduced-motion static; nav never clips content at 360/390/768/1024/1440; logo mark approved (or interim explicitly labelled).

---

## Phase 2 — Devotional CMS and reader ✅ COMPLETE (23 Nov 2026)
**Build**
- Tables `0003`; Tiptap editor; paste-from-Word cleanup; image/audio upload
- Draft → preview → schedule → publish → archive; revision history
- Server-side scheduling in church timezone; `promote_scheduled_content` cron
- Reader: font scale, bookmark, share, copy (permitted), audio
- Archive: by date, month, year; search; category filter
- Home devotional card wired to real data
- `revalidateTag` on publish

**Tests:** frozen-clock day boundary (Lagos + DST zone); publish permissions (editor yes, reviewer no); offline read; search relevance; editor round-trip fidelity.
**Exit gate:** an editor can publish tomorrow's devotional in under 5 minutes; it appears at 00:00 Lagos; it reads offline after one visit.

---

## Phase 3 — Bible system (≈3 weeks, licensing-dependent) — **IN PROGRESS: reader slice live**
**Build**
- Tables `0004`; **multi-version registry** with `storage_mode`, provider and licence flags (`BIBLE_VERSIONS.md`)
- Import pipeline (USFM/OSIS/VPL/JSON) with integrity gates and checksum; **all Tier A public-domain versions** bundled (KJV, ASV, WEB, YLT, BBE, DARBY, DRA, Yoruba 1900)
- `proxied` provider client + licence-bounded cache for licensed texts (NIV / NLT / GNT / YCB as contracts land)
- Reader: books OT/NT grouped, chapters, verse selection → highlight/note/copy/share
- Version picker sheet (Free / Premium groups, `Offline` / `Online only` badges, paywall for locked versions)
- Per-version attribution footer; copy/offline/search governed by flags
- Font scale; reading position restore; reading plans + progress + continue
- Admin: Bible versions page (status, flags, expiry, attribution preview, import report)

**Tests:** multi-version import integrity (31,102-verse gate + spot verses per version); flags honoured for copy/search/offline/download; proxied cache expiry; no silent fallback between translations; Yoruba diacritics render at all sizes; highlight uniqueness per version; plan progress across timezones.
**Exit gate:** at least 8 public-domain versions live with correct attribution; every licensed version has written terms on file before activation; reader usable one-handed at 360 px; no text shipped without a recorded licence.

---

## Phase 4 — Prayer centre (≈2 weeks)
**Build**
- Tables `0005`; journal CRUD, categories, reminders, answered, archive
- Prayer request form: anonymity, confidentiality, follow-up, consent capture
- Staff queue: assigned-only, status workflow, internal notes, updates visible to submitter
- Reminder scheduling (provider-agnostic)
- Privacy UX: clear distinction between "my private journal" and "sent to the church"

**Tests:** **full deny-suite** (prayer_team cannot read journals; member cannot read others' requests; anon cannot read requests); consent required; rate limits; export.
**Exit gate:** RLS deny tests green; a pastor cannot see a journal in any UI or API path; audit records every staff view of a request.

---

## Phase 5 — Media and worship (≈2–3 weeks)
**Build**
- Tables `0006–0007`; sermon + hymn CMS; R2 audio; Stream video
- Player: play/pause/seek/speed/volume/±15 s, background, resume, mini-player
- Library: filters (speaker, category, date, topic), search, bookmark, share
- Hymns: lyrics, number, audio, favourite, search, copyright note
- Downloads (premium) with manifest, meter, cancel, purge
- "Continue listening" strip on Home

**Tests:** network loss mid-playback; range requests on iOS; entitlement enforced server-side; signed URL expiry; resume accuracy; a11y on player controls.
**Exit gate:** 40-minute sermon plays start-to-finish on a throttled connection with correct resume; no public URL for premium audio.

---

## Phase 6 — Events, announcements, live (≈2 weeks)
**Build**
- Tables `0008–0009`; event CRUD, calendar view, registration, capacity/waitlist
- Announcements with priority, expiry, audience
- Notification campaigns: audience preview, dedupe, schedule, delivery log
- Notification preferences UI + web push registration
- Live page: schedule, YouTube integration, **verified** live status, replay
- ICS calendar export / add-to-calendar

**Tests:** dedupe (send twice → one delivery); timezone; capacity boundaries; expired announcements hidden; live=off when unverified; iOS push caveat surfaced.
**Exit gate:** an event reminder arrives once, at the right local time; the app never claims "LIVE" without verification.

---

## Phase 7 — Discipleship (≈2 weeks)
**Build**
- Tables `0011`; courses → modules → lessons; text/audio/video/PDF
- Progress, resume, completion
- Quizzes with server-side grading (`grade_quiz` RPC), attempt limits
- Course CMS, preview lessons, publish/schedule

**Tests:** answers never leak to client; scoring correctness; progress persistence; premium gating.
**Exit gate:** a member completes a 5-lesson course on mobile and resumes correctly after a week.

---

## Phase 8 — Member features and freemium (≈1–2 weeks)
**Build**
- Profile, preferences, appearance, language, privacy
- Testimonies: submit → review → approve → publish, with consent
- Bookmarks/downloads/notes/registrations hubs
- Account export + delete
- **Payments** (D-01 adopted — implement at Phase 8): plans, Paystack checkout, webhook, entitlement, premium paywall sheet, restore, cancel, grace period

**Tests:** webhook forgery rejected; client cannot grant entitlement; refund revokes at period end; export contains everything owned; delete purges private rows and anonymises lawful records.
**Exit gate:** a user can subscribe, use premium, cancel, and still read everything free — with no dark patterns.

---

## Phase 9 — Church operations — **DEFERRED, requires written approval**
Membership, branches, departments, volunteers, pastoral appointments, directory with consent controls. Architecture keeps room; no schema is created until approved.

---

## Phase 10 — Production hardening (≈2 weeks)
- Security review against `SECURITY.md` §10; RLS re-audit; auth/authz review
- Accessibility audit (axe + manual + 3 elderly testers)
- Performance audit vs `ARCHITECTURE.md` §10 budgets
- PWA matrix: iOS Safari, Android Chrome, desktop, offline, quota, update flow
- Backup restore drill (executed, recorded)
- Monitoring + alerts + runbook; incident response rehearsal
- Privacy notice, terms, NDPC assessment, sub-processor list
- SEO/OG, sitemap, robots, 404/500, canonical
- Release: PWA live, admin live, content backlog of 30 days in place, support channel staffed

**Exit gate:** every checkbox in `SECURITY.md` §10 ticked; restore proven; zero serious axe violations; Lighthouse targets met; sign-off by ministry.

---

## MVP cut line

**Ship after Phase 6** (+ the profile/testimony slice of Phase 8) if the date matters. That covers §37 items 1–14. Defer Phase 7 (courses) and payments-first-launch if needed — but **do not** defer Phase 4's privacy work or Phase 10's restore drill.

| Scenario | Phases | Duration |
|---|---|---|
| Full v1 | 1–8 + 10 | ~18–21 weeks |
| MVP launch | 1–6 + 8 (partial) + 10 | ~14–16 weeks |
| Devotional-first pilot | 1–2 + 10 (lite) | ~5–6 weeks |

The pilot option is worth serious consideration: it gets the daily habit into members' hands in six weeks, and every later module ships into an audience that already opens the app.

---

## Phase reporting template (§36 step 7)

```
PHASE N REPORT
Features implemented:
Files changed:
Database changes (migrations, policies):
Security changes:
Tests executed (command → result):
Failures found and fixed:
Known issues remaining:
Dependencies / accounts required:
Deployment implications:
Next phase recommendation:
Awaiting approval to proceed: yes
```
