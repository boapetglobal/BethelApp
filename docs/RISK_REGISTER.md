# BETHEL — RISK REGISTER

**L** = likelihood (1–5) · **I** = impact (1–5) · **Score** = L×I. Reviewed at the start and end of every phase.

| # | Risk | L | I | Score | Trigger / early warning | Mitigation | Owner |
|---|---|---|---|---|---|---|---|
| R1 | **Tier C Bible contracts not secured** — premium Bible tier launches with fewer versions than promised | 4 | 4 | 16 | No signed terms by Phase 3 | Tier A public-domain roster ships regardless (ADR-015); procurement starts Phase 1; proxy client built so a contract is a config + QA task, not a rewrite | Product |
| R2 | **Content operations stall** — no devotionals/sermons when app launches | 4 | 5 | 20 | Fewer than 14 days of backlog by Phase 5 | Build import tool in Phase 2; name a church content owner in writing; launch gate = 30 days backlog; pilot with 7 days | Ministry |
| R3 | **Prayer data exposure** (journal or requests) | 2 | 5 | 10 | Any staff UI requesting journals; any analytics query touching prayer | Separate tables (ADR-005); deny-suite in CI; no exports; audit every staff view | Engineering |
| R4 | Freemium gates content the church considers essential | 2 | 4 | 8 | Member complaints; pastor objection | Free/paid line adopted (D-01); never gate today's devotional, prayer, reading, or sermon audio; WEB remains free as modern English | Ministry |
| R5 | Store wrapper later breaks Paystack monetisation | 2 | 4 | 8 | A request for "an app on Play Store" | D-04 adopted: PWA-first; model IAP before any store launch | Product |
| R6 | **Admin CMS scope creep** delays MVP | 4 | 3 | 12 | Sidebar grows past 8 modules in Phase 4 | Enforce the 8-module MVP; defer Bible admin, branches, departments | Product |
| R7 | Audio egress cost surprise | 3 | 3 | 9 | Monthly R2/Stream bill rising faster than users | Zero-egress R2, HLS at ≤128 kbps, premium download caps, usage dashboard | Engineering |
| R8 | **Low-end Android performance** — older congregation on cheap devices | 3 | 4 | 12 | Lighthouse < 85 on 360 px; INP > 200 ms | 360 px baseline, JS budget, font subsetting, no heavy motion, test on a real 2019 device | Engineering |
| R9 | NDPA/GDPR non-compliance at launch | 3 | 5 | 15 | No privacy notice; no consent record; no DSR flow | Compliance section in `SECURITY.md` §7; notice review before Phase 8; DSR built in Phase 8 | Product |
| R10 | Logo mark artwork rejected late | 3 | 3 | 9 | Mark not approved by end of Phase 1 | D-03 approved in principle; splash does not depend on the mark; keep interim labelled as interim | Design |
| R11 | Scheduling/timezone bugs cause wrong devotional day | 3 | 3 | 9 | "Today's devotional" wrong near midnight | Server-side date resolution, frozen-clock tests Lagos + DST zone, cron monitoring | Engineering |
| R12 | Notification fatigue → users disable push | 3 | 3 | 9 | Uninstall/disable spike after a campaign | Default off except explicit daily opt-in; quiet hours; campaign cap 2/week; dedupe | Product |
| R13 | Single developer / bus factor | 3 | 4 | 12 | Only one person can deploy | Documentation in `docs/`, runbook, CI, infra-as-config, second reviewer for migrations | Engineering |
| R14 | Sermon audio storage grows unbounded | 2 | 3 | 6 | 150+ sermons, >10 GB | Retention policy, 96 kbps archive tier, optional old-sermon pruning | Engineering |
| R15 | Paystack webhook outages / duplicates | 3 | 3 | 9 | Duplicate subscription activations | Idempotency by event id, reconciliation job, manual entitlement tool with audit | Engineering |
| R16 | Course content never produced | 4 | 2 | 8 | Courses module empty after Phase 7 | Ship one course only; treat courses as post-MVP if content absent | Ministry |
| R17 | Testimony/prayer abuse (spam, harassment) | 3 | 3 | 9 | Anonymous form flooded | Turnstile, rate limits, length caps, review queue, blocklist | Engineering |
| R18 | Accessibility gaps for elderly members | 3 | 3 | 9 | Users cannot read small text; contrast complaints | Tokens with measured contrast, 4-step font scale, 3 testers aged 60+ in Phase 10 | Design |
| R19 | iOS PWA limitations cause complaints ("no notifications") | 4 | 2 | 8 | iPhone users report no push | Detect iOS-not-installed and explain; do not claim delivery | Product |
| R20 | Backup restore never actually tested | 2 | 5 | 10 | First restore attempt happens during an incident | Restore drill every phase from Phase 2; record result | Engineering |
| R21 | Migration applied to production without rollback | 2 | 4 | 8 | Hotfix SQL run manually | Staging-first rule, migration review, forward-only + compensating migration | Engineering |
| R22 | Secret leakage (service role / Paystack) | 2 | 5 | 10 | Key committed, or used in a client file | CI grep + gitleaks, server-only modules, rotation procedure | Engineering |

## Top five to watch
**R2, R1, R9, R8, R6** — R2 (content) and R1 (contracts) are not engineering problems, and both can still delay a launch more certainly than any bug. Both need ministry-side action started now, in Phase 1, not at their phase boundary.

## Escalation
Any risk with score ≥ 15 is reported in the phase report even if unchanged. A risk that materialises becomes an ADR entry in `DECISIONS.md` describing the actual outcome, not a quiet edit to this table.
