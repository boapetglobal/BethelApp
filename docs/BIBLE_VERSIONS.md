# BETHEL — BIBLE VERSION REGISTRY AND LICENSING POLICY

> Supersedes the single-translation assumption in D-02 (see `DECISIONS.md` ADR-015). BETHEL ships **many** translations; the schema, reader and search must never assume one.
>
> **Nothing in this document is legal advice, and no licence status below is confirmed.** Every translation is `unverified` until the rights holder's written terms are on file. §9 forbids assuming translations are free.

---

## 1. Design principle

**A translation is a licensed asset with behaviour flags, not a string in a config file.**

Each version declares what may be done with it: store it, search it, copy from it, download it, sell access to it. The reader, search, copy button, offline builder and paywall all read those flags. When a licence lapses, the version deactivates gracefully instead of the church discovering the breach in a publisher's letter.

---

## 2. Storage modes

| Mode | Text lives | Offline | Search | Copy | Best for |
|---|---|---|---|---|---|
| **`bundled`** | `bible_verses` in Postgres | per `allow_offline` | local `tsvector` | per `allow_copy` | Public-domain and freely distributable texts |
| **`proxied`** | Fetched from provider at request time; cached only within the provider's permitted window | **no** | only if provider permits, else disabled | per `allow_copy` | Licensed texts whose terms forbid bulk storage |

Bundled text is ~31,102 verses ≈ 1.3–1.6 MB per version. Eight bundled versions is ~12 MB — irrelevant to Postgres. The constraint is **legal, not technical**, which is why `proxied` exists: it lets the app offer a licensed translation without ever storing a corpus it may not store.

**Cache discipline for proxied versions:** page-scoped CDN cache with `s-maxage` set to whatever the provider permits (often hours, sometimes zero), no persistent client storage, no service-worker caching, and an explicit "Available online" badge in the UI. When the network is down, a proxied version says so — it does not silently fall back to a different translation, because that would misattribute scripture.

---

## 3. Proposed roster

Tiers reflect **commercial class**, not quality. Free = legally distributable without per-user payment. Premium = licensed and therefore gated (consistent with D-01: licensed modern translations are premium).

### Tier A — Free, public domain (bundled)

| Version | Abbrev | Language | Notes | Verify |
|---|---|---|---|---|
| King James Version | KJV | English | Default. Public domain in most jurisdictions; UK Crown letters-patent nuance should be confirmed for UK distribution. | ⬜ |
| American Standard Version (1901) | ASV | English | Public domain; scholarly, literal. **Deactivated** 17 Dec 2026 — ministry asked for the Good News Version in its place (row kept, inactive). | ⬜ |
| World English Bible | WEB | English | Public domain, **modern English** — the free-tier answer to "I don't understand the KJV" | ⬜ |
| Young's Literal Translation | YLT | English | Public domain; study/literal | ⬜ |
| Bible in Basic English | BBE | English | Public domain; simplified vocabulary — strong for ESL and older readers | ⬜ |
| Darby Translation | DARBY | English | Public domain | ⬜ |
| Douay-Rheims | DRA | English | Public domain; serves Catholic members | ⬜ |
| Yoruba Bible (BFBS, 1900) | YO1900 | Yoruba | Classic Yoruba text. **Confirm public-domain status and obtain a clean digital source** — many Yoruba digital texts are re-typed with tone marks lost. | ⬜ |

### Tier B — Free with attribution (bundled or proxied per terms)

| Source | Coverage | Notes |
|---|---|---|
| eBible.org / similar free-distribution libraries | Many African-language and minority-language texts, downloadable as USFM/OSIS/VPL | Ideal for Igbo, Hausa, Nigerian Pidgin, Efik, Urhobo, Idoma etc. **Each item must be checked individually** — "on a free site" is not a licence. |

This tier is where BETHEL can genuinely differentiate from the reference app: a Nigerian church with members across language groups can read scripture in the language they pray in.

### Tier C — Licensed (proxied, premium)

| Version | Abbrev | Rights holder (to approach) | Notes |
|---|---|---|---|
| New International Version | NIV | Biblica | The most-requested modern English translation |
| New Living Translation | NLT | Tyndale House | Readable, popular with young adults |
| New King James Version | NKJV | Thomas Nelson | Bridges KJV familiarity and modern English |
| English Standard Version | ESV | Crossway | Study-oriented |
| Christian Standard Bible | CSB | Holman | Modern, literal-leaning |
| New American Standard Bible | NASB | Lockman | Literal, study |
| Amplified Bible | AMP | Zondervan | Expansive; niche but requested |
| The Message | MSG | NavPress | Paraphrase; useful for teens, controversial for study |
| Good News Translation (Good News Version) | GNT/GNV | American Bible Society | **Requested as the replacement for ASV.** Copyright ABS; general fair use allows only up to 500 verses and forbids an entire book — full Bible in the app needs written permission / a licence (`licensing@americanbible.org`). Do not import until permission is on file. |
| Contemporary English Version | CEV | American Bible Society | Plain English |
| New International Reader's Version | NIrV | Biblica | Simplified — good for teens and new readers |
| Yoruba Contemporary Bible | YCB | Biblica | The modern Yoruba option; essential for younger Yoruba members |

**Recommendation for Phase 3:** ship **all Tier A** (8 versions, zero licensing risk) plus **NIV, NLT, GNT, YCB** if agreements land. Four licensed versions cover ~90 % of real requests. Do not procure all twelve at once — each one is a contract, an attribution obligation, a renewal date and a support question.

### Audio Bible
Separate licence, separate cost, usually per-listener or per-stream. Treat as its own product decision; do not bundle it into the text agreement discussion.

---

## 4. Schema additions

Applied to `bible_versions` (see `DATABASE_SCHEMA.md` §3.3):

```sql
alter table bible_versions
  add column storage_mode      text not null default 'bundled'
      check (storage_mode in ('bundled','proxied')),
  add column provider          text not null default 'direct'
      check (provider in ('direct','api_bible','ebible','dbp','publisher')),
  add column provider_ref      text,              -- external translation id
  add column abbreviation      text not null,     -- KJV, NIV, YO1900
  add column language_code     text not null,     -- ISO 639-1/3, e.g. 'en', 'yo'
  add column script            text default 'Latn',
  add column is_premium        boolean not null default false,
  add column sort_order        integer default 100,
  add column verse_count       integer,
  add column checksum          text,              -- import integrity
  add column imported_at       timestamptz,
  add column license_holder    text,
  add column license_expires_at timestamptz,      -- null = perpetual
  add column license_notes     text,
  add column attribution_html  text,              -- rendered in reader + picker
  add column allow_copy        boolean not null default false,
  add column allow_offline     boolean not null default false,
  add column allow_search      boolean not null default false,
  add column allow_download    boolean not null default false,
  add column max_cache_hours   integer default 0; -- proxied caching window
```

Unique: `(abbreviation)`; index `(is_active, is_premium, sort_order)`.

**Live flags are the only source of truth.** No hard-coded "if version === 'niv'" anywhere in the codebase.

---

## 5. Behaviour matrix (defaults, override per licence)

| Version class | Offline | Search | Copy | Download | Premium |
|---|---|---|---|---|---|
| Tier A public domain | ✅ | ✅ | ✅ | ✅ | no |
| Tier B free w/ attribution | per terms | per terms | per terms | usually ✅ | no |
| Tier C licensed, storage permitted | per terms | per terms | usually ✅ (bounded) | usually ❌ | yes |
| Tier C licensed, no storage | ❌ | provider-only | per terms | ❌ | yes |

---

## 6. Reader and picker UX

1. **Version picker** — a full-height sheet, grouped `Free` and `Premium`, each row showing abbreviation, full name, language, and badges: `Offline` / `Online only`. Current version marked. Remembers last choice per user (`user_preferences.bible_version_id`).
2. **Premium rows** — tapping a locked version opens the paywall sheet, not a dead end. The paywall states the price, the benefit ("NIV, NLT, GNT and Yoruba Contemporary"), restore and dismiss (the reference app's dead-end paywall is the anti-pattern).
3. **Reader footer** — attribution always visible for the active version, e.g. `Scripture quotations marked NIV® are taken from THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, Copyright © Biblica, Inc.® Used by permission.` Per-version, from `attribution_html`.
4. **Offline honesty** — a proxied version shows "Available online" before the user tries, and a clear message on failure. Never substitute a different translation silently.
5. **Copy** — the copy action is hidden, not merely disabled, when `allow_copy` is false, and a short note explains why (a disabled control with no reason is a bug report).
6. **Search** — scoped to the active version by default, with a visible "search all free versions" toggle. Results always label their version.
7. **Compare** — optional parallel view for two **bundled** versions; excluded for proxied versions (two provider calls per verse is neither cheap nor honest).
8. **Yoruba typography** — verify ẹ, ọ, ṣ and tone marks render at every size in both themes. A font that drops a tone mark changes the word. Add a render test with a known Yoruba verse.

---

## 7. Import pipeline

```
source (USFM | OSIS | VPL | provider JSON)
  → normalise to (book, chapter, verse, text)
  → canonical 66-book mapping (OSIS codes)
  → integrity gates:
       • verse count == 31,102 (Protestant canon; 31,103 if versification differs — record the variance)
       • book count == 66
       • spot verses: Gen 1:1 · Ps 23:1 · John 3:16 · Rom 8:28 · Rev 22:21
       • no empty verses, no HTML, no mojibake, no lost diacritics
  → checksum
  → COPY load into staging table
  → diff report vs existing version (added/removed/moved verses)
  → promote to bible_verses
  → set imported_at, verse_count, checksum
```

- Loads use `COPY`/batched inserts — never 31k individual round-trips.
- Deuterocanonical books: store with a `canon` column if a Catholic translation is offered; do not silently drop them.
- Versification differences (e.g. Psalm titles counted as verse 1 in some traditions) are **recorded, not normalised away** — otherwise references drift between versions.
- Every import is reproducible from a recorded source URL + checksum.

---

## 8. Licence lifecycle

| Stage | Action |
|---|---|
| Procurement | Written terms on file (PDF) in `docs/licenses/<abbrev>/`, with contact and date |
| Activation | Flags set from the terms — not from assumption |
| Renewal | `license_expires_at` + cron alert at 60/30/7 days to the church admin |
| Expiry | Version auto-deactivates: hidden from the picker, existing bookmarks retained but shown with a notice ("This translation is no longer available") |
| Removal | Never delete a user's highlight/note rows; they retain the reference and version label |
| Audit | Every flag change written to `audit_logs` |

**Legal file structure**
```
docs/licenses/
├── kjv/  terms.md · source.txt
├── niv/  agreement.pdf · terms-summary.md · attribution.txt
└── ...
```

---

## 9. Costs and complexity

| Item | Impact |
|---|---|
| Tier A (8 versions, bundled) | No licence cost. ~12 MB DB. Import ≈ 2 days. **Recommended for Phase 3.** |
| Each Tier C version | Contract + attribution + renewal + testing ≈ 2–4 days engineering per version, plus whatever the publisher charges |
| Proxied infrastructure | Provider client, cache layer, graceful-degradation UI ≈ 3–4 days one-off |
| Audio Bible | Separate agreement; per-listener costs; storage/delivery via R2 |
| Phase 3 duration | +1 week over the single-version plan for multi-version UX, import pipeline and licence admin |

---

## 10. Verification checklist before any version goes live

- [ ] Written licence/terms on file, dated, with holder named
- [ ] Flags in `bible_versions` match the terms exactly
- [ ] Attribution rendered in reader **and** picker, in the required wording
- [ ] Verse count and spot checks pass
- [ ] Yoruba/multi-script diacritics render correctly (if applicable)
- [ ] Copy/search/offline/download behave as declared — tested, not assumed
- [ ] Premium gating enforced server-side (signed request, not hidden button)
- [ ] Expiry alert scheduled
- [ ] Marketing copy does not overstate what is included ("60+ translations" is a claim that must be true)
