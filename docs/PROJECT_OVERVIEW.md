# BETHEL — PROJECT OVERVIEW

| | |
|---|---|
| **App name** | BETHEL |
| **Ministry** | Christ Mission at Bethel International Ministry |
| **Ministry identity** | Jesu Oloruko Aperire |
| **Motto** | Our God Answers Prayers |
| **Product** | Mobile-first Christian spiritual companion (PWA) + church CMS |
| **Model** | Freemium, no advertising (ADR-010), voluntary giving (see D-06) |
| **Stack** | Next.js · TypeScript · Tailwind · shadcn/ui · Supabase (Postgres, Auth, Storage) · Cloudflare R2/Stream · Vercel |
| **Primary language** | English UI, Yoruba scripture/hymns (D-07) |
| **Church timezone** | Africa/Lagos (configurable) |
| **Status** | Phase 2 complete — Phase 3 ready to start |
| **Bible** | Multi-version registry: 8 public-domain versions free, licensed versions premium |

---

## What BETHEL is

One place where a member can read today's devotional, open the Bible, keep a private prayer journal, send a prayer request to the church, listen to last Sunday's sermon, find a hymn, register for a programme, and continue a discipleship course — on a cheap Android phone, on a slow connection, and partly offline.

It is not a church website in an app shell, and it is not a devotional reader with extras bolted on. It is a ministry platform with a publishing CMS behind it, so the church — not a developer — owns the content.

## Who it serves

| Persona | Need | Design consequence |
|---|---|---|
| **The daily member** (opens at 06:00) | Today's word, fast, readable | Home answers "what is today's devotional" in one tap; offline included |
| **The older member** (60+, small phone) | Legible text, no hunting | 4-step font scale, high contrast tokens, large targets, testers aged 60+ |
| **The seeker / first-time visitor** | No sign-up wall | Guest access to all public content; sign-in only for private records |
| **The prayer warrior / prayer team** | Requests with confidentiality | Scoped queue, assignment, audit, no journal access |
| **The busy pastor** | Publish the word in minutes | Editor with paste-cleanup, scheduling, preview, one publish button |
| **The media volunteer** | Upload a sermon without training | Metadata-light form, auto variants, honest processing states |
| **The diaspora member** | Timezone-correct content, data-light audio | Per-user timezone, HLS at ≤128 kbps, resume playback |
| **The administrator** | Real numbers, not vanity | Dashboard shows actual rows or honest empty states |

## Scope

**MVP (launch):** Home · daily devotional + archive · Bible reader with multi-version picker (public-domain free, licensed premium) · prayer journal · church prayer requests · sermon audio · hymns · events · announcements · notifications/reminders · bookmarks · profile · admin CMS · secure auth · PWA install · offline devotional · basic admin analytics.

**Post-MVP:** courses & quizzes · testimonies · downloads/offline packs · premium tier · reading plans (advanced) · live service integration · testimonies media.

**Deferred until approved:** membership records · branches · departments · volunteers · member directory · giving in-app.

**Never:** fake data in production · fake "LIVE" claims · ads · selling member data · granting administrators access to private prayer journals.

## Documentation map

| File | Contents |
|---|---|
| `PHASE_0_REPORT.md` | The 22-section Phase 0 report; start here |
| `PROJECT_OVERVIEW.md` | This file — the one-page orientation |
| `ARCHITECTURE.md` | Stack, folders, rendering, offline, media, search, payments, CI |
| `DATABASE_SCHEMA.md` | Tables, enums, relationships, RLS matrix, migrations |
| `SECURITY.md` | Threat model, auth, RBAC/PBAC, RLS strategy, privacy, audit |
| `PERMISSIONS.md` | Permission catalogue and full role matrix |
| `DESIGN_SYSTEM.md` | Measured colour tokens, type, spacing, components, splash |
| `BIBLE_VERSIONS.md` | Multi-version roster, storage modes, licensing policy, import pipeline |
| `PHASE_ROADMAP.md` | Phases 1–10, estimates, exit gates, MVP cut line |
| `DECISIONS.md` | ADR log (14 entries) |
| `RISK_REGISTER.md` | 22 risks with mitigations |
| `OPEN_QUESTIONS.md` | What the ministry must answer, with safe defaults |
| `IMPLEMENTATION_LOG.md` | Chronological build log; test evidence |

## Invitations to the ministry

Decisions D-01 … D-08 are adopted. What remains is **procurement and artwork**, not policy:

1. **Bible contracts (D-02 widened):** rank the three licensed versions you want most, and tell us whether the church already holds any publisher permission. Tier A public-domain versions ship regardless.
2. **Logo artwork (D-03):** approve the text-free mark produced in Phase 1, or nominate the original designer to supply it.
3. **Content owner:** name the person who will publish devotionals weekly, and commit to 30 days of backlog before launch.
4. **Paystack:** open the church settlement account before Phase 8, and confirm the price points.
5. **Yoruba source text:** confirm which Yoruba Bible edition the church uses in print, so the digital text matches what members hear in church.
