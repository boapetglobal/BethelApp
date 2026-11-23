# BETHEL — OPEN QUESTIONS FOR THE MINISTRY

Each question has a **safe default** so that work is never blocked. If no answer arrives by the phase that needs it, the default is adopted and recorded in `DECISIONS.md`.

---

## Blocking now (Phase 1–3)

| # | Question | Default if unanswered |
|---|---|---|
| Q1 | **What is free and what is premium?** (D-01) Which content must never be gated? | **ANSWERED 23 Nov 2026 — D-01 adopted.** Free: today's devotional, full archive, Bible (all free/public-domain versions), journal, requests, sermon audio streaming, events, announcements. Premium: offline packs, licensed modern translations + audio Bible, courses, transcripts. |
| Q2 | **Which Bible translation(s)?** English and Yoruba. Do you already hold any licence or printed-text permission? | **ANSWERED 23 Nov 2026:** multiple versions alongside KJV and Yoruba. Roster and policy in `BIBLE_VERSIONS.md`. Remaining sub-questions: which licensed versions to procure first, and whether any publisher relationship already exists. |
| Q2a | **Do you already hold a licence or written permission for any modern translation** (NIV, NLT, NKJV, GNT, Yoruba Contemporary) via the church, a partner ministry, or a Bible society? | Assume none; begin procurement at Phase 1 so agreements land before Phase 3. |
| Q2b | **Which licensed versions matter most to your members?** Rank three. | NIV, NLT, GNT (widely used in Nigeria), then Yoruba Contemporary. |
| Q2c | **Audio Bible** — wanted at launch, or later? It is a separate licence and cost. | Defer to post-MVP; record as a separate product decision. |
| Q3 | **Approve a text-free logo mark?** Or may we contact the original designer? Any hard rules (no recolouring, no cropping)? | **APPROVED IN PRINCIPLE (D-03).** Artwork reviewed at the Phase 1 gate. Still needed: permission to contact the original designer, and any hard rules. |
| Q4 | **PWA only, or must BETHEL appear on Play Store / App Store?** | **ANSWERED (D-04):** PWA only for MVP. |
| Q5 | **Who owns publication?** Name the person(s) who will write and publish devotionals, and their weekly cadence. | Church admin role created; publishing blocked until a named owner exists. |
| Q6 | Do devotionals have categories (Adult / Teens / Children)? One per day, or one per category per day? | One per day, category optional. |
| Q7 | **Are existing devotionals in Word, PDF, WhatsApp or print?** May we import 30 days of backlog? | Build the paste-cleanup import; church provides 30 days. |

## Branding

| # | Question | Default |
|---|---|---|
| Q8 | Exact ministry name style: "Christ Mission at Bethel International Ministry" — is "Int'l" acceptable in tight spaces? | Full name in wide layouts, "Christ Mission at Bethel" in narrow, never "CMBIM". |
| Q9 | Are `#071A35` / `#D4AF37` official brand colours or a proposal? | Use as specified; token layer already corrects contrast issues. |
| Q10 | Are there existing fonts in church print material? | Inter + Literata + Cormorant Garamond. |
| Q11 | May photographs of services and members be used? Written consent process? | No member faces until a consent process exists; use approved architecture/interior imagery. |

## Content & media

| # | Question | Default |
|---|---|---|
| Q12 | **Sermon audio**: existing archive? Format, hosting, who uploads weekly? | Phase 5 begins with 12 recent sermons; R2 storage; media volunteer uploads. |
| Q13 | **Hymns**: which hymnal? Copyright status? Yoruba/English/both? | Curate 40 public-domain hymns; licence flagged per hymn; no lyrics published without a rights note. |
| Q14 | **Courses**: is there existing discipleship material? Who teaches? | Defer Phase 7 until material exists; ship one course only. |
| Q15 | **Live services**: YouTube channel URL and regular schedule? | Live page shows schedule; "LIVE" appears only when verified via API. |
| Q16 | Announcements: who approves urgent ones? Is there an existing WhatsApp broadcast? | Priority field + approver role; WhatsApp remains the emergency channel. |
| Q17 | Testimonies: who reviews, and what is the rejection policy? | Content reviewer role; publication requires explicit consent + reviewer approval. |

## Operations & compliance

| # | Question | Default |
|---|---|---|
| Q18 | **Giving**: is in-app giving wanted? Existing channel (bank/Paystack link)? | Out of scope for MVP; link to existing channel only (D-06). |
| Q19 | Who is the **data protection contact**? Has NDPC registration been assessed? | Church admin acts as contact; assessment before Phase 10; notice drafted in Phase 8. |
| Q20 | Retention: how long may prayer requests be kept after resolution? | 24 months, then archived/anonymised. |
| Q21 | Are minors (teens/children devotionals) using the app? Guardian consent process? | Under-13: read-only public content, no submissions, no profile. |
| Q22 | Support channel for members (email, WhatsApp, phone)? | In-app "Support" + a monitored church email. |
| Q23 | Domain name and hosting budget ceiling? | Dedicated subdomain on the church's domain; ~$70/month infra. |
| Q24 | Who holds production credentials (Supabase, Paystack, domain)? | At least two named people, with documented rotation. |

## Freemium specifics (if D-01 approved)

| # | Question | Default |
|---|---|---|
| Q25 | Price points in NGN and USD? Annual discount? | ₦1,500/mo · ₦12,000/yr · $4.99/mo · $39.99/yr — validate with Paystack fees. |
| Q26 | Free trial? | 7 days on annual only. |
| Q27 | Should premium be giftable / sponsored for members who cannot pay? | Yes — a "sponsor a member" pool, built in Phase 8 if capacity allows. |
| Q28 | Refund policy for digital subscriptions? | 7-day goodwill refund, entitlement revoked at period end. |

---

**How to answer:** reply by ID (e.g. "Q2b: NIV, GNT, NLT; Q5: Sister X"). Unanswered items default automatically at the phase boundary and the default is recorded in `DECISIONS.md`, so silence never stalls the build — it just chooses the safer option.
