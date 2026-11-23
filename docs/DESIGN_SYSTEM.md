# BETHEL — DESIGN SYSTEM
Spiritual · elegant · modern · premium · warm · peaceful · clean · trustworthy · accessible · minimal

---

## 1. Colour tokens

Palette from §3, with **measured contrast** (WCAG 2.2). Values marked ⚠ were unusable as defined and have been corrected in the token layer.

### 1.1 Core

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--navy` | `#071A35` | Primary dark surface, headings, splash | 17.38:1 on white ✔ |
| `--navy-2` | `#102A4C` | Elevated dark surface, dark-mode cards | 13.6:1 on white ✔ |
| `--gold` | `#D4AF37` | **Accent only**: rules, icon strokes, sheen, active dot | 2.10:1 on white ✘ text · 8.27:1 on navy ✔ |
| `--gold-ink` | `#8A6D1F` | Gold-tinted text on light (when truly needed) | 5.1:1 ✔ |
| `--royal` | `#2563EB` | Primary action, links, focus | 5.17:1 on white ✔ |
| `--royal-ink` | `#1D4ED8` | Pressed/hover | 6.3:1 ✔ |
| `--bg` | `#F5F7FB` | App background | — |
| `--surface` | `#FFFFFF` | Cards, sheets | — |
| `--teal` | `#0D9488` | Growth/progress accents, **large text or icons only** | 3.74:1 ⚠ small text |
| `--teal-ink` | `#0F766E` | Teal small text | 5.47:1 ✔ |
| `--text` | `#111827` | Body copy | 17.74:1 ✔ |
| `--text-2` | `#64748B` | Secondary on white | 4.76:1 ✔ |
| `--text-2-on-bg` | `#5A6879` | Secondary on `--bg` | 5.30:1 ✔ (the original pair measures 4.44:1 ⚠) |
| `--border` | `#E2E8F0` | Dividers, input borders | structural only |
| `--border-strong` | `#CBD5E1` | Focus-adjacent, checkboxes | structural |
| `--success` | `#16A34A` | Icons, badges | 3.30:1 ⚠ |
| `--success-ink` | `#15803D` | Success text | 4.6:1 ✔ |
| `--warning` | `#F59E0B` | Fills only, never text | 2.15:1 ✘ |
| `--warning-ink` | `#B45309` | Warning text | 4.68:1 ✔ |
| `--danger` | `#DC2626` | Errors, destructive | 4.83:1 ✔ |
| `--info` | `#0284C7` | Informational | 4.10:1 ⚠ use `--info-ink` `#0369A1` (5.93:1) for text |

**Rules**
1. Gold is never body text on light surfaces. It is structure, not information.
2. No colour conveys meaning alone: pair with an icon or label.
3. Warning always sits inside a chip with `--warning-ink` text, never as text colour on white.
4. Reading surfaces (Bible, devotional) are `--surface` on white, not tinted — tint reduces long-form legibility.

### 1.2 Dark theme mapping

| Light | Dark | Note |
|---|---|---|
| `--bg #F5F7FB` | `#0B1220` | Not pure black; reduces halation for long reading |
| `--surface #FFFFFF` | `#111C2E` | Elevation via lightness, not shadow |
| `--text #111827` | `#E8EDF5` | 15.9:1 on dark surface |
| `--text-2 #64748B` | `#9AA9BF` | ≥ 4.6:1 on `#111C2E` |
| `--border #E2E8F0` | `#1E2C42` | |
| `--royal #2563EB` | `#5B8DF7` | Darker blue fails on dark |
| `--gold #D4AF37` | `#E5C766` | Slightly lifted |

Dark mode must be **reviewed on device**, not just computed. Screenshot every module in both themes before a phase closes.

### 1.3 Gradients
Permitted: one navy→navy-2 vertical for hero surfaces; a navy→royal 12 % overlay for media scrims for text legibility. Forbidden: rainbow gradients, gradient text, gradient buttons (the reference app's blue→red devotional card is exactly the "cheap-looking gradient" §3 warns about).

---

## 2. Typography

| Role | Face | Fallback | Sizes |
|---|---|---|---|
| UI / labels / controls | **Inter** (variable) | system-ui | 12 / 14 / 16 / 18 |
| Body reading | **Literata** | Georgia, serif | 17–19, line-height 1.7–1.8 |
| Display / church identity | **Cormorant Garamond** or **EB Garamond** | Georgia | 30 / 38 / 48 |
| Numerals in data | Inter tabular (`font-variant-numeric: tabular-nums`) | — | — |

Type scale: `12 · 14 · 16 · 18 · 20 · 24 · 30 · 38 · 48`.

Rules:
- Weights: 400 / 500 / 600 only. No 800/900 — it reads cheap.
- Serif never appears in buttons, labels, tabs, or form fields.
- Max measure 68 characters for reading, 42 for mobile paragraphs.
- Headings use `text-wrap: balance`; body uses `text-wrap: pretty`.
- Self-host `woff2`, subset Latin (+ Yoruba diacritics for Yoruba content: ẹ ọ ṣ and tone marks). Yoruba tone marks are not optional — a font that drops them changes scripture meaning.
- User font scale 4 steps (0.9 / 1.0 / 1.15 / 1.3) persisted, applied to reading surfaces and UI.

---

## 3. Space, radius, elevation

- **Space scale:** 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64. Only these.
- **Page gutter:** 20 mobile, 32 tablet, fluid (min 32) desktop. Content max 720 reading / 1200 dashboard.
- **Radius:** 8 (inputs, small), 12 (controls), 16 (cards), 20 (sheets), 999 (pills).
- **Elevation:** one level only — `0 1px 2px rgba(7,26,53,.06), 0 8px 24px rgba(7,26,53,.08)` for floating surfaces (sheets, mini-player, dropdowns). Everything else is borders + spacing. §3 forbids card-heavy layouts; use dividers and whitespace first, cards only for discrete objects.
- **Density:** comfortable by default; never compact on the member app.

---

## 4. Components (build before screens)

**Primitives** — Button (primary / secondary / ghost / danger; sm-md-lg; loading; disabled; icon), IconButton (40 px min target), Input, Textarea, Select, Combobox, Checkbox, Radio, Switch, SegmentedControl, Tabs, Badge, Chip (filter, removable), Avatar, Tooltip, Dialog, Sheet, Drawer, Toast, Skeleton, ProgressRing, ProgressBar, Divider, Pagination, EmptyState, ErrorState, OfflineBanner.

**Domain** — DevotionalCard, DevotionalReader, VerseText, VerseActionMenu, BibleChapterNav, ReadingPlanCard, PlanDayRow, PrayerEntryCard, PrayerRequestForm, SermonCard, SermonPlayer, MiniPlayer, HymnRow, EventCard, AnnouncementBanner, CourseCard, LessonView, QuizQuestion, TestimonyCard, PaywallSheet, SubscriptionStatus, NotificationPrefRow, DownloadRow, StorageMeter.

**Brand** — BethelSplashScreen, BethelLoader (`full | section | inline`), BethelLogo (`full | mark | mono`), BethelWordmark, BethelErrorBoundary.

### 4.1 Interaction targets and states

- Minimum target 44 × 44 px (48 for primary actions).
- Every interactive element defines: rest, hover, focus-visible (2 px `--royal` ring at 2 px offset), active, disabled, loading.
- Icon-only buttons always carry an `aria-label`.
- Destructive actions require confirmation with the object named ("Delete this prayer entry?"), never a bare "Are you sure?".

### 4.2 Shell rules (prevents the reference app's defects)

1. The app shell owns `padding-bottom: calc(nav-height + env(safe-area-inset-bottom) + 8px)` — pages never re-implement it. Content cannot slide under the tab bar.
2. Nav labels are `white-space: nowrap; min-width: 0; font-size: 11px` with an ellipsis **never** applied to a full word: label text is short by design ("Home", "Bible", "Prayer", "Media", "Profile").
3. Horizontal scrollers (date strips) use `scroll-padding-inline` and an edge mask, so a partial item is visibly scrollable rather than randomly clipped.
4. Single-line titles use `line-clamp` with a deliberate 2-line allowance for cards; never mid-word ellipsis on a primary title.
5. Media cards always have a placeholder (brand-tinted gradient + mark at 12 % opacity) — never a blank void.
6. Banners are constrained to the content column; no negative margins.
7. Every list defines empty, loading, error and offline states.

---

## 5. Branded loading experience (mandatory, §2,501+)

### 5.1 Splash sequence

| t | Event |
|---|---|
| 0 ms | Navy `#071A35` field (also the OS splash colour, so there is no white flash) |
| 80 ms | Logo fades in, scale 0.96 → 1.0, 420 ms, `ease-out` |
| 520 ms | Single gold sheen sweeps the logo mask, 900 ms, 12 % opacity, masked to the artwork only |
| 900 ms | Wordmark **BETHEL** fades up 8 px |
| 1040 ms | "Christ Mission at Bethel International Ministry" fades up |
| 1160 ms | "JESU OLORUKO APERIRE" — "OUR GOD ANSWERS PRAYERS" fades up |
| 1500 ms | Cross-fade to app shell, 300 ms |
| ≤ 1800 ms | Hard ceiling. If data is not ready, hand off to `BethelLoader` — do not hold the splash |

### 5.2 Loader variants

| Variant | Where | Behaviour |
|---|---|---|
| `full` | Cold start, auth resolution, first admin load | Centred mark, 3 px gold arc, label optional |
| `section` | Bible chapter, media list, archive page | Skeleton shaped like the content, 1.2 s max before showing a retry |
| `inline` | Buttons, search, form submit | Spinner replacing label; width locked so no layout shift |

Rules: never full-screen on route change (§2,641); never artificial delay; no spinner for < 200 ms of work (use nothing, or a 150 ms delay threshold); `prefers-reduced-motion` → static mark, no arc, no sheen, no stagger.

### 5.3 Logo variants and constraints

| Variant | Size | Constraint |
|---|---|---|
| Full crest | ≥ 160 px | Original artwork, untouched |
| Mark (text-free) | 24–160 px | **Requires ministry approval** — this is a new asset |
| App icon | 1024 / 512 / 192 | Mark on navy, 66 % safe area, no text, no thin strokes < 8 px at 1024 |
| Notification icon | 96 | Monochrome white silhouette on transparent; Android tints it, so gradients vanish |
| Favicon | 32/16 | Mark, simplified further |
| Mono | any | Single-colour silhouette for dark/light/print |

---

## 6. Iconography & imagery

- **Icons:** Lucide, 1.75 px stroke, 20/24 px. Never mix icon families. Navigation icons are distinct silhouettes (home, book, praying hands, headphones, person) — a user must identify a tab without reading.
- **Photography:** real church imagery only, approved by the ministry. No stock "generic hands raised" unless the church explicitly chooses it. Faces require consent.
- **Illustration:** none by default. §3 warns against decoration; the logo is the brand's only ornament.
- **Devotional artwork:** 16:9 or 4:5, ≤ 120 KB WebP/AVIF at display size, with a text-overlay-safe area.
- **Alt text mandatory** on all content images; decorative images use `alt=""`.

---

## 7. Motion

| Token | Value |
|---|---|
| `--dur-fast` | 120 ms (hover, press) |
| `--dur-base` | 200 ms (sheet, fade, expand) |
| `--dur-slow` | 320 ms (page transition) |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` |
| `--ease-in-out` | `cubic-bezier(.4,0,.2,1)` |

Permitted: fade + 8 px rise, sheet slide, accordion height, progress fill, mini-player slide, splash (once).
Forbidden: parallax, infinite decorative loops, spring bounce on text, autoplay carousels, shimmer > 1.2 s.
Reduced motion: all transforms removed, opacity-only at ≤ 120 ms, static logo.

---

## 8. Accessibility (AA minimum, AAA for reading text)

- Contrast: all body text ≥ 4.5:1; large text ≥ 3:1; the corrected tokens above are the only ones cleared for text.
- Focus: visible ring on every focusable element; no `outline: none` without replacement.
- Keyboard: full tab order; skip-link on public and admin; dialogs trap focus and restore it; `Esc` closes.
- Semantics: landmarks (`header`, `nav`, `main`), one `h1` per page, heading order preserved, lists as lists.
- Forms: label above field, `aria-describedby` for help/error, error announced via `role="alert"`, never colour-only.
- Screen readers: `aria-live` for async results (search, prayer saved), `aria-current="page"` on nav.
- Motion/sound: reduced-motion honoured; no audio autoplay; media always has a pause control.
- Text scaling: 200 % zoom without loss of content or function; no fixed-height text containers.
- Timing: no time-limited actions except OTP/payment, which announce the limit.
- Language: `<html lang="en">`, with `lang="yo"` on Yoruba passages so screen readers switch voice.
- Elderly-first review: 3 members aged 60+ test the devotional and prayer flows before launch.

---

## 9. Content design (voice)

- Warm, plain, reverent. Short sentences. No hype, no exclamation stacking, no "unlock your destiny" language.
- Never manufacture urgency ("Only 3 spots left!") or guilt for streaks (§7I forbids shame mechanisms).
- Buttons are verbs that name the outcome: "Read today's devotional", "Send prayer request", "Start plan".
- Empty states teach: "No bookmarks yet. Tap the bookmark icon while reading to save a devotional here."
- Error messages say what happened and the next action; they never blame the user.
- Dates: "Mon, 23 Nov" in lists; "23 November 2026" in detail. Times with timezone in admin, local in app.
- Currency: `₦1,500` / `$4.99` with the code shown in pricing tables.

---

## 10. Deliverables checklist for Phase 1

- [ ] `tokens.css` (light + dark), Tailwind v4 theme mapping
- [ ] Fonts self-hosted, subset, preloaded, with Yoruba glyph coverage verified
- [ ] Storybook (or equivalent fixture page) for every primitive in both themes
- [ ] Brand components: Splash, Loader ×3, Logo ×3 variants
- [ ] App shell with correct safe-area insets, mini-player slot, nav rail at ≥ 1024
- [ ] Axe clean on the component gallery
- [ ] Contrast audit script run in CI against the token file (fails build on any text token < 4.5:1)
- [ ] Logo variants approved by the ministry (D-03), notification icon tested on Android
