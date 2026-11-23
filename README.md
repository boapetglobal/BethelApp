# BETHEL

**Christ Mission at Bethel International Ministry** — *Jesu Oloruko Aperire* · *Our God Answers Prayers*

A mobile-first Christian spiritual companion: daily devotional, Bible, prayer, sermons, events and discipleship — as an installable PWA with a church-run CMS behind it.

> **Phase 1 (foundation) is complete. Phase 2 has not started.** Read `docs/PHASE_ROADMAP.md` for what each phase delivers and `docs/IMPLEMENTATION_LOG.md` for exactly what was and was not verified.

---

## Stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS v4 · Supabase (Postgres, Auth) · Vercel.
No CSS-in-JS, no state library for server data, no component framework. Details and deviations in `docs/ARCHITECTURE.md`.

## Getting started

```bash
npm install
cp .env.example .env.local     # add Supabase URL + anon key
npm run dev
```

The app runs **without** credentials: navigation, design system, splash and PWA all work, and anything needing data shows an explicit configuration notice instead of invented content.

### Database

The project is live. Two ways to apply migrations:

```bash
# 1. Session pooler + the migration runner (works without Docker/IPv6)
#    DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-1-eu-west-1.pooler.supabase.com:5432/postgres"
node scripts/apply-migrations.mjs
```

```bash
# 2. Standard Supabase CLI, from an initialised local project
npx supabase link --project-ref <ref>
npx supabase db push
```

Then bootstrap the first administrator: create an account in the app, put its email in
`supabase/bootstrap_admin.sql`, and run that file in the SQL editor (or via `psql`).

> Migrations `0001`–`0005` are applied to the live project and recorded in
> `supabase_migrations.schema_migrations`. The application's data paths (anon read,
> draft hiding, authenticated insert, publish, public visibility) were verified
> against it; see `docs/IMPLEMENTATION_LOG.md`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `start` | Production build and serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (flat config) |
| `npm test` | Unit + invariant tests (Vitest) |
| `npm run format` | Prettier |
| `npm run db:reset` | Rebuild the local database |

## What exists today (Phase 1)

- Design tokens for light/dark, contrast-checked in CI; Inter + Literata + Cormorant Garamond.
- App shell: bottom tab bar with safe-area insets, desktop nav rail, sticky header, skip link.
- Branded splash and three loader variants, with reduced-motion support.
- Home framework: greeting in church time (`Africa/Lagos`), identity, honest empty states.
- Auth screens (sign-in, register, verify, forgot, reset) wired to real Supabase calls.
- Admin shell with a permission-aware sidebar; disabled modules state their phase instead of 404ing.
- PWA: manifest, icons, offline page, service worker, install prompt.
- Migrations `0001` (extensions, enums, helpers) and `0002` (profiles, RBAC/PBAC, settings, home blocks, audit) with RLS on every table.

## What deliberately does not exist yet

Devotionals, Bible text, prayer, media, events, courses and payments. Each module shows its phase number; none shows demo data. This is a hard rule from the specification (§1 rules 7–10).

## Repository layout

```
app/          routes: (public) (auth) (admin) + api surface
components/   ui primitives · bethel brand · layout · admin · auth
lib/          env, auth, permissions, supabase clients, validation, utils
supabase/     migrations
tests/        design tokens, permissions, RLS coverage, timezone, helpers
docs/         specification, architecture, schema, security, roadmap, ADRs
scripts/      brand asset derivation
```

## Documentation

Start at `docs/PROJECT_OVERVIEW.md`. The Phase 0 report (`docs/PHASE_0_REPORT.md`) explains every architectural decision and its justification.

## Licence and content

Church branding, name and identity belong to Christ Mission at Bethel International Ministry. Bible translations are used only under verified licences (see `docs/BIBLE_VERSIONS.md`); the app ships no scripture text until that is on file.
