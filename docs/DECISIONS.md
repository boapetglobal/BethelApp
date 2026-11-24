# BETHEL — DECISIONS (ADR log)

Newest last. Statuses: **proposed** · **accepted** · **superseded** · **rejected**. Every decision that changes architecture, scope, brand or law gets an entry.

---

### ADR-001 — Single Next.js app for member PWA and CMS
**Status:** accepted (Phase 0)
**Context:** §4 defines four interfaces; a separate admin SPA would double design system, auth and deploy surface. §2.4 rule 22 forbids unnecessary complexity.
**Decision:** One Next.js app, route groups `(public)` and `(admin)`, one Supabase project, path-based admin.
**Consequences:** Shared components and types; admin bundle must be code-split; no independent admin deploy. Revisit only if the CMS outgrows the member app (unlikely at this scale).

### ADR-002 — PWA-first, no app-store wrapper at MVP
**Status:** **accepted 2026-11-23** (D-04 adopted by the ministry)
**Context:** §5 specifies PWA. Freemium + Paystack + store distribution collides with Apple/Google in-app-purchase rules for digital goods.
**Decision:** Ship as an installable PWA. Do not wrap in Capacitor for the MVP.
**Consequences:** No 15–30 % store cut, no review delays, instant updates. Costs: iOS push requires installation (16.4+); store discoverability is lost (mitigate with QR codes, WhatsApp, church announcements, and an SEO-optimised web presence). If store presence later becomes a ministry requirement, model IAP before pricing is published.

### ADR-003 — Audio on Cloudflare R2, not Supabase Storage
**Status:** accepted (Phase 0)
**Context:** §5 allows "an appropriately documented external media storage provider". A growing sermon library on Supabase Storage incurs egress charges proportional to listening.
**Decision:** Audio in R2 (zero egress), video on Cloudflare Stream/Mux, images and PDFs in Supabase Storage.
**Consequences:** Two storage providers; signed-URL logic differs per provider; documented in `ARCHITECTURE.md` §6.

### ADR-004 — Bible licence flags are database facts
**Status:** accepted (Phase 0)
**Context:** §9 forbids assuming translations are free. Rendering code that "just copies" a verse will eventually violate a licence.
**Decision:** `bible_versions.allow_offline | allow_search | allow_copy | attribution_text` are consulted by reader, search, copy action and offline pack builder.
**Consequences:** Some UI affordances are conditional per translation. That is correct behaviour, not a bug report.

### ADR-005 — Prayer journal and prayer requests are separate systems
**Status:** accepted (Phase 0)
**Context:** §10B forbids administrators accessing personal journals. A single table with a `visibility` column is the standard way this leaks.
**Decision:** Two tables, no FK, no shared view, no shared export, no shared RPC. `prayer_journal:read_any` exists as a permission code assigned to nobody and asserted in tests.
**Consequences:** Slight duplication of categories and UI; absolute privacy boundary that survives future feature requests.

### ADR-006 — Tiptap JSON as the content format
**Status:** **accepted 2026-11-23** (D-05 adopted)
**Context:** §20 requires an editor whose output remains renderable. Storing raw HTML invites XSS and migration pain; MDX in a repo excludes non-technical editors.
**Decision:** `content_json` (ProseMirror) as source of truth, `content_text` derived for search, `content_html` cached at publish for fast rendering.
**Consequences:** Need a whitelist renderer for React and a sanitised HTML path for caching. Editor round-trips are testable.

### ADR-007 — Deny-by-default RLS with permission functions
**Status:** accepted (Phase 0)
**Context:** §23 requires RLS; role-name checks in policies become unmaintainable and recursive.
**Decision:** No policy = no access. Permissions resolved by `private.has_permission(code)` (`security definer`, pinned `search_path`). Per-command policies. `update` always has `with check`.
**Consequences:** Every new table starts invisible, which is safer but requires discipline to add policies in the same migration as the table.

### ADR-008 — Published status is never inferred from a timestamp
**Status:** accepted (Phase 0)
**Context:** §8 requires server-side scheduling in a configurable timezone.
**Decision:** `status` is authoritative; `scheduled_for` triggers promotion via `pg_cron`; public policies require `status='published' and deleted_at is null and published_at <= now()`.
**Consequences:** A cron outage delays publication — mitigated by an admin "publish now" action and a monitoring alert on cron failure.

### ADR-009 — Freemium boundary (D-01)
**Status:** **accepted 2026-11-23** (ministry adopted the proposed boundary)
**Context:** §27 excludes premium from MVP and forbids gating basic spiritual content; the product owner has stated the app is freemium.
**Decision:** Free forever: today's devotional, full archive, Bible (all free/public-domain versions), prayer journal, prayer requests, sermon audio streaming, events, announcements, profile. Premium: offline packs, licensed modern translations + audio Bible, full course library, transcripts/study guides, extended downloads. No ads, ever.
**Consequences:** Satisfies §27's principle while enabling revenue. Requires pricing which invites store-rule complexity (ADR-002).

### ADR-010 — No advertising
**Status:** accepted (Phase 0)
**Context:** §3 requires a peaceful, trustworthy, premium feel; third-party ads would break it, and §28 forbids profiling.
**Decision:** No ad network, no sponsored content, no affiliate links. Monetisation is subscriptions and voluntary giving only.
**Consequences:** Revenue ceiling is lower; trust and brand are preserved.

### ADR-011 — Gold is decorative, never informational
**Status:** accepted (Phase 0)
**Context:** `#D4AF37` measures 2.10:1 on white — unusable as text. §3 requires gold as accent, not overwhelming.
**Decision:** Gold for rules, strokes, sheen, active dots and on-navy text only. Add `--gold-ink #8A6D1F` for the rare gold-tinted label on light.
**Consequences:** Some design-sheet colours are corrected in tokens; documented in `DESIGN_SYSTEM.md` §1.

### ADR-012 — Text-free logo mark requires explicit approval
**Status:** **accepted in principle 2026-11-23** (D-03). The simplified mark is approved as a direction; the actual artwork is reviewed by the ministry at the end of Phase 1 before any icon ships.
**Context:** §13 forbids redesign without approval; the crest is unreadable below ~120 px and unusable as a notification icon.
**Decision:** Keep the source untouched; derive a text-free mark for icons only, approved by the ministry; use the full crest for splash and brand moments.
**Consequences:** Phase 1 can ship with the full crest plus a clearly-labelled interim mark, but store/PWA icons need the approved mark before public launch.

### ADR-013 — Web push default, provider behind an interface
**Status:** accepted (Phase 0)
**Context:** §26 forbids permanent provider lock-in; §14 forbids duplicate delivery.
**Decision:** `NotificationProvider` interface with a self-hosted web-push implementation first, OneSignal/FCM as an alternative. Dedupe on `(campaign_id, user_id)`.
**Consequences:** Provider swap is a config change; iOS requires install, and the UI must say so rather than silently failing.

### ADR-014 — English UI + Yoruba scripture/hymns at MVP
**Status:** **accepted 2026-11-23** (D-07 adopted)
**Context:** The ministry identity is bilingual ("Jesu Oloruko Aperire"); full i18n triples content work.
**Decision:** Interface in English; Yoruba scripture, hymns and ministry identity strings rendered with correct diacritics and `lang="yo"`. All UI strings externalised so full i18n is a config change later.
**Consequences:** Requires a font with Yoruba diacritic coverage and translatable string infrastructure from Phase 1.

### ADR-015 — Multi-version Bible roster supersedes the single-translation MVP
**Status:** accepted 2026-11-23 (ministry instruction, supersedes the narrow reading of D-02)
**Context:** D-02 recommended starting with KJV only. The ministry requires more translations alongside KJV and Yoruba. §9 requires licensing discipline, not licensing minimalism.
**Decision:** BETHEL ships a **multi-version registry** from Phase 3: all public-domain Tier A texts (KJV, ASV, WEB, YLT, BBE, DARBY, DRA, Yoruba 1900) plus as many Tier C licensed texts as are contracted (target: NIV, NLT, GNT, YCB). Full roster and licence policy in `BIBLE_VERSIONS.md`.
**Consequences:** Schema, reader, search, copy, offline and paywall must all be version-aware from the first commit — no single-version shortcuts. Phase 3 grows by ≈1 week. Each licensed version adds contract, attribution, renewal and test burden. `bible_versions` flags, not code branches, decide behaviour.

### ADR-016 — Two storage modes for scripture: bundled and proxied
**Status:** accepted 2026-11-23
**Context:** Most licensed modern translations permit display but forbid storing a full corpus or enabling offline use. A single storage model would either break the law or exclude licensed versions entirely.
**Decision:** `bible_versions.storage_mode ∈ {bundled, proxied}`. Bundled text lives in `bible_verses` with local search/offline per flags. Proxied text is fetched per request with a cache window bounded by the licence (`max_cache_hours`), never persisted client-side, and visibly marked "Available online".
**Consequences:** Two code paths in the reader and search; provider client and graceful degradation required; no silent fallback to another translation (misattribution risk).

### ADR-017 — Licensed translations are premium content
**Status:** accepted 2026-11-23
**Context:** ADR-009 gates licensed modern translations behind premium as cost recovery. Adding many translations makes that boundary load-bearing.
**Decision:** Tier A public-domain translations and Tier B freely-distributable texts are free. Tier C licensed translations are premium, granting the whole licensed set rather than per-version purchases.
**Consequences:** Free users still receive a modern-English option (WEB) and a Yoruba text, so no one is locked out of comprehensible scripture — this is what keeps the arrangement consistent with §27. Premium entitlement is checked server-side before a proxied fetch or signed asset is issued.

### ADR-018 — Splash animation is CSS, not Motion
**Status:** accepted 2026-11-23 (Phase 1)
**Context:** §2,594 recommends Motion. The splash paints before React hydrates; driving it from a JS animation library makes the first frame depend on bundle download and hydration on a 3G connection.
**Decision:** The splash and loader motion is CSS keyframes plus `prefers-reduced-motion`. Motion remains a dependency for interactive motion from Phase 2 (sheets, lists, card transitions).
**Consequences:** Splash works with JavaScript still loading, and the animation adds no bytes. Motion is currently an unused dependency and must earn its place in Phase 2.

### ADR-019 — Hand-written service worker, not Serwist
**Status:** accepted 2026-11-23 (Phase 1)
**Context:** Phase 1 needs precache, an offline fallback and a hard rule against caching private routes. Serwist adds a build integration and a second caching configuration to reason about.
**Decision:** `public/sw.js` with an explicit allow-list: static assets cache-first, navigation network-first with `/offline` fallback, `/admin`, `/profile`, `/auth`, `/api` never touched.
**Consequences:** ~120 lines to maintain; no plugin lock-in. Revisit if the app later needs background sync and precache manifests.

### ADR-020 — `proxy.ts` replaces `middleware.ts`
**Status:** accepted 2026-11-23 (Phase 1)
**Context:** Next.js 16 deprecates the `middleware` file convention in favour of `proxy`.
**Decision:** Session refresh and route protection live in `proxy.ts`; `lib/supabase/middleware.ts` keeps the logic so the convention rename does not touch the auth code.
**Consequences:** No deprecation warning; the auth behaviour is unchanged.

### ADR-021 — Explicit table grants (0004)
**Status:** accepted 2026-11-23 (Phase 2)
**Context:** Applying migrations by direct SQL produced `42501 permission denied` for `anon` even though every RLS policy was correct: RLS filters rows, it does not grant privileges, and tables created outside Supabase's tooling did not inherit its default grants.
**Decision:** One migration states the privilege model: `anon` SELECT, `authenticated` SELECT/INSERT/UPDATE/DELETE, `service_role` ALL, plus `alter default privileges` so future tables inherit it.
**Consequences:** RLS remains the row-level control; grants are the table-level control. Both are now explicit and reviewed together.

### ADR-022 — `published_at` comes from the database clock (0005)
**Status:** accepted 2026-11-23 (Phase 2)
**Context:** RLS compares `published_at <= now()`. Setting it from the application server introduced a second clock; during verification a correctly published row stayed invisible because the app was marginally ahead.
**Decision:** A `before insert or update` trigger fills `published_at` with `now()` when a row becomes published. Scheduled promotion already used `now()` in SQL.
**Consequences:** Publication visibility depends on one clock. The application never writes a publish timestamp.

### ADR-023 — Database access through the session pooler
**Status:** accepted 2026-11-23 (Phase 2, operational)
**Context:** `db.<ref>.supabase.co` resolves to IPv6 only and was unreachable from the build machine. The project region is `eu-west-1` (derived from the AWS IPv6 ranges file).
**Decision:** Migrations and scripts connect via `aws-1-eu-west-1.pooler.supabase.com:5432` with the `postgres.<ref>` user. `scripts/apply-migrations.mjs` performs the migration run, because `supabase db push` requires an initialised local project and otherwise reports "up to date" while doing nothing.
**Consequences:** No Docker and no IPv6 required. Credentials are supplied per-execution via `DATABASE_URL`; nothing is committed.

### ADR-024 — Global canonical book table, version-scoped chapters**Status:** accepted 2026-11-23 (Phase 3)
**Context:** The earlier schema plan put `version_id` on `bible_books`, which would duplicate 66 rows per translation. Only the text differs between Protestant translations; the canon and ordering are shared.
**Decision:** `bible_books` is global (osis_code, name, testament, canonical_order, chapter_count). `bible_chapters` and `bible_verses` are version-scoped.
**Consequences:** Adding a translation costs only its chapters and verses (~31k rows). A Catholic or Orthodox canon will need a `canon` column and a version-to-book availability table before those translations can be imported.

### ADR-025 — Voluntary giving replaces the premium tier
**Status:** accepted 2026-11-24 (supersedes ADR-009 / D-01)
**Context:** D-01 proposed a freemium boundary with licensed translations and offline packs behind a subscription. The ministry has concluded that support-the-ministry giving is the better model: members should never meet a paywall in a church app.
**Decision:** All content is free. No entitlement, no subscription, no gated page. A `/give` page accepts voluntary contributions through Paystack, with no relationship to access.
**Consequences:** Simpler and safer — no entitlement forgery, no app-store payment conflict, no "you cannot read this" moment. Costs D-01 expected premium to cover (licensed translations, audio hosting) must come from giving or the ministry budget. The Bible reader stays public-domain until a licence is funded. Paystack onboarding is still needed, but only a simple one-off transaction flow: no plans, no recurring billing, no cancellation logic.
