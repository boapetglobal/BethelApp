# BETHEL — ARCHITECTURE

Companion to `PHASE_0_REPORT.md` §3. This document holds the technical detail the report summarises.

---

## 1. Stack (adopted from §5, deviations documented)

| Layer | Choice | Version policy |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript (strict) | Pin minor; upgrade deliberately |
| React | React 19 | Via Next.js |
| Styling | Tailwind CSS v4 + CSS variables | Tokens in `app/globals.css` |
| Components | shadcn/ui (Radix primitives) | Vendored into `components/ui` |
| Icons | Lucide | — |
| Motion | `motion` | Respect reduced-motion |
| Forms | React Hook Form + Zod | One schema shared client/server |
| Data | Supabase (Postgres, Auth, Storage, Realtime, Edge Functions) | supabase-js v2 |
| Server state | RSC + server actions; TanStack Query only for client-cached views | — |
| Client state | Zustand (theme, font scale, player, downloads) | persisted |
| PWA | Serwist | — |
| Charts (admin) | Recharts | — |
| Tables (admin) | TanStack Table | — |
| Editor (CMS) | Tiptap | JSON storage |
| Dates | `date-fns` + `date-fns-tz` | Never hand-roll timezone maths |
| Testing | Vitest, Testing Library, Playwright, axe | — |
| Monitoring | Sentry, Vercel Analytics | — |
| Hosting | Vercel + Supabase + Cloudflare (DNS/WAF/R2/Stream/Turnstile) | — |

**Deviations from §5:** audio on Cloudflare R2 instead of Supabase Storage (zero egress); video on Cloudflare Stream/Mux; `motion` package name. Everything else adopted as written.

---

## 2. Rendering and caching

| Surface | Rendering | Cache |
|---|---|---|
| Home | RSC, `revalidate = 60`, tag `home` | ISR + CDN |
| Devotional reader | RSC, tag `devotional:<date>` | ISR, invalidated on publish |
| Devotional archive | RSC, paginated, tag `devotional:archive` | ISR 300 s |
| Bible chapter | RSC, tag `bible:<version>:<book>:<chapter>` | ISR 1 day, immutable-ish |
| Sermon list/detail | RSC, tags `sermons`, `sermon:<slug>` | ISR 300 s |
| Events / announcements | RSC, tag `events` / `announcements` | ISR 120 s |
| Prayer journal | Client, authenticated | `no-store` |
| Notes/bookmarks/progress | Client + RLS | `no-store` |
| Admin | Client, dynamic | `no-store` |

Invalidation = `revalidateTag` inside the publish server action, never a time-based hope.

**Streaming:** every authenticated page uses `loading.tsx` with a content-shaped skeleton. No spinner-only pages except `/admin` boot.

---

## 3. Module boundaries

```
lib/services/devotionals.ts   → queries + publish + schedule
lib/services/bible.ts         → versions, chapters, search, licence gating
lib/services/prayer.ts        → journal (owner) | requests (staff)
lib/services/media.ts         → sermons, hymns, playback state
lib/services/events.ts
lib/services/comms.ts         → announcements, campaigns
lib/services/learning.ts
lib/services/notifications.ts → provider abstraction
lib/services/payments.ts      → Paystack verify, entitlement
lib/services/audit.ts         → writeAudit()
lib/auth/*                    → session, requirePermission, requireOwnership
```

Rules:
- Pages/components never import `@supabase/supabase-js` directly; they call services.
- Services accept a validated input type and a caller context, never raw `FormData`.
- Every service function that mutates writes an audit entry where the action is listed in `SECURITY.md` §8.
- Every service function that reads private data asserts ownership in code **and** relies on RLS.

---

## 4. Offline architecture

```
Serwist SW
├── precache: shell, fonts, brand, /offline, /devotional
├── runtime: devotionals (SWR 7d), images (CacheFirst 30d), bible chapters (licence-gated)
└── never cache: /profile/*, /prayer/journal*, /admin/*, authenticated JSON
IndexedDB (Dexie)
├── offlinePacks (manifest, checksums, byte size)
├── journalDrafts (pending sync)
├── playerState
└── prefs
```

Sync rules:
- Journal entries created offline are queued with `client_uuid`; server upserts on `(user_id, client_uuid)` → idempotent.
- Downloads are explicit, user-initiated, sized, cancellable, resumable where the browser allows.
- Storage meter always visible in `/profile/downloads`; "clear all" is one tap.
- Eviction: the app detects `QuotaExceededError`, prunes the oldest pack, and tells the user what was removed.
- Bible offline is allowed only when `bible_versions.allow_offline` is true; the UI states the reason when it is not.

---

## 5. Notification implementation

```
campaign (admin action)
  → audience resolved server-side (SQL view, permission-checked)
  → notification_recipients rows (dedupe: campaign_id + user_id)
  → queue → Edge Function → provider
  → provider receipt → status update + notification_logs
```

- Provider interface in `lib/services/notifications.ts`: `send()`, `validateSubscription()`, `prune()`.
- Daily devotional scheduler runs every 5 min, selects users whose **local** delivery hour matches, and whose `notification_preferences.daily_devotional` is true.
- Templates are code-owned (`notification_templates.code`) so copy changes are reviewable, not typed into a database field by an admin at 5 a.m.
- Deep links are validated against an internal route allow-list.
- Suppression list for bounced/invalid endpoints; `failure_count > 5` removes a subscription.

---

## 6. Media pipeline

```
upload (admin, server action)
  → validate MIME + size (server)
  → images: Sharp → AVIF/WebP variants (400/800/1600) → Supabase Storage
  → audio: transcode/publish target 96–128 kbps AAC + HLS for long sermons → R2
  → video: provider upload → store playback ID
  → media_assets row (checksum, bytes, dimensions, duration, license)
```

- Never store bytes in Postgres.
- Range requests must work (Safari requires it for audio scrubbing).
- Signed URLs: 10-minute TTL for premium audio; public CDN path for free sermons.
- Playback resume: `media_progress` updated every 15 s while playing and on pause/unload.
- Download packs: manifest JSON + files in Cache Storage with checksum verification.

---

## 7. Search

| Domain | Implementation |
|---|---|
| Devotionals | `tsvector` (title A, reference B, body C) + `websearch_to_tsquery`; fallback `pg_trgm` for typos |
| Sermons | Same, plus speaker filter |
| Hymns | `tsvector` over title + lyrics; number lookup |
| Bible | `tsvector` per verse, **only if** `bible_versions.allow_search`; results show reference + snippet, with the licence attribution |
| Global | Header search queries devotionals + sermons + hymns, grouped results |

No external search service at MVP scale (≈ tens of thousands of rows). Revisit only if search latency exceeds 300 ms p95.

---

## 8. Payments

```
/premium → server action creates Paystack transaction (amount from plans, not client)
        → hosted checkout
        → webhook (signature verified, idempotent by event id)
        → payment_records upsert
        → subscriptions activated
        → entitlement read server-side on every premium request
        → signed media URL issued only after check
```

- `plans` holds price, interval, Paystack plan code, features JSON.
- Grace period: 3 days past `current_period_end` with a banner, then downgrade.
- Restore/cancel: self-serve page reading `subscriptions`; cancellation goes through provider API with audit.
- No client-side "success" screen grants anything.

---

## 9. Timezone and scheduling

- Church timezone in `app_settings.church_timezone`, default `Africa/Lagos` (UTC+1, no DST).
- Devotional "today" is computed with `date-fns-tz` in the church timezone on the **server** and passed to the client as a resolved date string.
- `scheduled_for` is stored UTC; the CMS displays it in church time with the timezone labelled.
- Push delivery uses each user's own `notification_preferences.timezone` (default church timezone).
- Tests freeze the clock and assert the 23:59/00:01 boundary in Lagos and in a DST timezone (`Europe/London`).

---

## 10. Performance budget

| Metric | Target |
|---|---|
| LCP (mobile, 3G fast) | < 2.5 s |
| INP | < 200 ms |
| CLS | < 0.1 |
| JS shipped to Home | < 180 KB gzip |
| Fonts | ≤ 3 files, ≤ 90 KB total, subset |
| Home images | ≤ 300 KB above the fold |
| Bible chapter payload | < 60 KB HTML |
| Lighthouse mobile | ≥ 85 perf, ≥ 95 a11y, 100 PWA installable |
| Admin bundle | separate chunk; not loaded in the member app |

Techniques: RSC for content, no client-side data fetching on first paint, `next/image` with explicit sizes, AVIF/WebP, preconnect to R2/Stream, `font-display: swap`, no icon library tree-shake regressions, dynamic import for the audio player and editor.

---

## 11. CI/CD

```yaml
on: [pull_request, push to main]
jobs:
  quality:   tsc --noEmit · eslint · prettier --check
  unit:      vitest run --coverage
  build:     next build
  rls:       rls suite against ephemeral Supabase (local stack)
  e2e:       playwright against preview URL
  a11y:      axe scan
  audit:     npm audit --audit-level=high · gitleaks · service_role grep
  lighthouse: budgets on 3 routes
```

`main` requires: green CI, 1 review, no force-push. Production deploy is a manual promote from a verified preview.

---

## 12. Recording technical decisions

Every non-obvious choice gets an ADR in `DECISIONS.md`:

```
### ADR-00N — Title
Status: proposed | accepted | superseded by ADR-00M
Context: …
Decision: …
Consequences: …
```

The plan already anticipates this (§34 `DECISIONS.md`). Unrecorded decisions are how a codebase becomes unexplainable in six months.
