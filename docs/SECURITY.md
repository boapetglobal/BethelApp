# BETHEL — SECURITY ARCHITECTURE

> Threat-model-driven. The two highest-value assets in this application are **private prayer data** and **premium entitlement**. Everything below exists to protect one of them.

---

## 1. Security principles

1. **Deny by default.** No policy, no row. No permission, no action. No route, no access.
2. **Server decides.** UI hiding is cosmetic. Every mutation and every sensitive read is authorised server-side.
3. **Two independent checks for admin work.** Middleware gate + per-action permission assertion + database RLS. Three, ideally.
4. **Least privilege on data, not on roles.** `prayer_team` is not "an admin who also sees prayer"; it is a scoped reader of assigned requests and nothing else.
5. **Sensitive by structure.** Private data lives in separate tables so that a single forgotten `where` clause cannot leak it.
6. **Secrets never reach the client.** Enforced by lint + CI grep, not by discipline.
7. **Everything sensitive is audited, and audits are immutable.**
8. **No trust in client timestamps, prices, roles, entitlements or file types.**

---

## 2. Authentication

| Concern | Control |
|---|---|
| Provider | Supabase Auth (email + password for MVP) |
| Verification | Email verification **required** before journal, requests, downloads, notes |
| Sessions | PKCE, rotating refresh tokens, HTTP-only cookies via `@supabase/ssr`, idle timeout 30 days (member) / 8 hours (admin) |
| Password policy | Min 10 chars, breached-password check where available, no composition theatre |
| Recovery | Single-use token, 30-minute expiry, invalidate other sessions on reset |
| Enumeration | Uniform responses and uniform timing on register/recover |
| Brute force | Supabase rate limits + per-IP limiter on `/login` and `/forgot-password` |
| Guest | Real `anon` session; can read public content and submit consented forms, cannot own rows |
| MFA | Path exists via TOTP; enforced for `super_admin` before production launch |
| Social login | Deferred (§18: "if later approved") |

**Account lifecycle:** register → verify → profile bootstrap (trigger) → optional member claim → export → delete. Deletion is a soft-delete of `profiles` with private rows purged and lawful records anonymised (`payment_records` retained with `user_id` nulled and a salted reference).

---

## 3. Authorisation model

```
profiles ── user_roles ── roles ── role_permissions ── permissions(code)
                                    ▲
                          private.has_permission('devotional:publish')
                                    ▲
                    RLS policies · server actions · route guards
```

- **RBAC** answers "what kind of staff member is this".
- **PBAC** answers "may this actor perform this exact action on this exact record". Authorisation code always asks the second question.
- Permission codes are `<resource>:<action>` with optional scope suffix (`:read_assigned`, `:read_all`, `:export`).
- Resolution is **live from the database** per request (cached ≤ 60 s in memory, keyed by user id + role version). Never trusted from JWT claims for privileged actions.
- A role may only be granted by an actor holding `role:grant` **and** only permissions the grantor already holds (no escalation).
- `admin_users` presence is required in addition to `user_roles` for `/admin` access — two records must agree.

---

## 4. Row Level Security

### 4.1 Non-negotiables

- `enable row level security` **and** `force row level security` on every table in `public` that is not pure reference data.
- Explicit `to anon` / `to authenticated` on every policy.
- Per-command policies; `update` always pairs `using` with `with check`.
- `(select auth.uid())` wrapping to avoid per-row re-evaluation.
- Ownership checks on `user_id`, never on `email`, `name` or `phone`.
- Public content policies assert `status = 'published' and deleted_at is null` — plus, where relevant, `published_at <= now()`.
- Storage policies mirror table policies; a signed URL is not an authorisation bypass.

### 4.2 Private-data tables (no staff path, ever)

`personal_prayer_entries`, `bible_notes`, `bible_highlights`, `bible_bookmarks`, `bible_reading_history`, `user_reading_plans`, `user_reading_progress`, `user_course_progress`, `user_lesson_progress`, `media_progress`, `media_favourites`, `downloads`, `notification_preferences`, `push_subscriptions`, `event_registrations` (own), `data_subject_requests` (own).

> A `super_admin` **cannot** read another user's prayer journal. There is no policy that permits it. If a lawful basis ever requires it, that is a new, separately approved, audited, consented mechanism (§10B) — not a flag flip.

### 4.3 Staff-scoped tables

`church_prayer_requests` (assigned or `read_all`), `testimonies` (pre-publication), `event_registrations` (export requires `event:export`), `media_assets` (pending review), `profiles` (limited column view), `audit_logs` (read only).

Use a **column-limited view** (`staff_profile_view`) for staff reads of `profiles` so phone/email are only visible with `member:read_contact`.

### 4.4 RLS testing (mandatory, per phase)

For every table and every actor type: `anon`, `member` (own + other user's row), `prayer_team`, `devotional_editor`, `event_admin`, `church_admin`, `super_admin`.

Assert **both** outcomes:
- allowed actor succeeds,
- every other actor receives `0 rows` or a `42501` error.

A phase with an untested deny path is not complete.

---

## 5. Application-layer controls

| Control | Detail |
|---|---|
| Server actions | `"use server"` modules begin with `requirePermission(code)` + Zod parse; no action trusts input shape |
| Route guards | `middleware.ts` for auth redirects only; **real checks in layouts/pages/actions** |
| Admin surface | `/admin/*` requires session + `admin_users.is_active` + role; 404 (not 403) for non-admins to avoid leaking the surface |
| IDOR | Every mutation re-reads the row and re-checks ownership/permission; no object id taken on faith |
| Mass assignment | Explicit column allow-lists in services; never spread request bodies into updates |
| Uploads | Server-side MIME sniffing, extension allow-list, size caps, image re-encode via Sharp (strips EXIF/GPS), virus-scan hook for documents |
| SSRF | No user-supplied URL is fetched by the server except explicit, allow-listed providers |
| XSS | Tiptap JSON rendered through a whitelist renderer; `dangerouslySetInnerHTML` only for sanitised publish-time HTML; CSP with nonces |
| CSRF | SameSite=Lax cookies + server actions + origin check on route handlers |
| Open redirect | `?next=` validated against an internal allow-list |
| Rate limits | login 10/10 min/IP, register 5/hr/IP, prayer request 5/hr/IP+user, testimony 3/hr, search 30/min, export 1/day |
| Bot defence | Cloudflare Turnstile on anonymous prayer request, testimony, registration |
| Enumeration | Slug-based public URLs; no sequential IDs in public paths |

### 5.1 Headers

```
Content-Security-Policy: default-src 'self'; img-src 'self' data: https://*.r2.dev https://i.ytimg.com;
  media-src 'self' https://*.r2.dev https://stream.cloudflare.com; frame-src https://www.youtube.com;
  script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://*.supabase.co;
  object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

---

## 6. Payments (freemium, decision D-01/D-04)

- **Server-side verification only.** A successful client callback grants nothing. The webhook is the source of truth.
- Webhook signature verified with the raw body; replay window enforced; `event.id` stored for idempotency.
- Amount and currency re-checked against `plans.price_minor` — never trust the client-sent amount.
- Entitlement = `subscriptions.status = 'active' and current_period_end > now()`.
- Plan changes and cancellations handled via webhook events; `cancel_at_period_end` respected.
- Refunds revoke entitlement at period end (configurable) and are audited.
- Premium content is never merely hidden client-side: media URLs are signed server-side per request, after entitlement check.
- No card data touches the application. Paystack hosted checkout only (PCI scope reduction).
- **Store rule warning:** if a native wrapper is adopted, Apple requires IAP for digital subscriptions; Google requires Play Billing for in-app digital goods. Selling church content via Paystack inside a store binary risks rejection. This is why D-04 recommends PWA-first.

---

## 7. Privacy & compliance

| Aspect | Position |
|---|---|
| Law | Nigeria Data Protection Act 2023 (primary), GDPR (diaspora), plus store/privacy-policy requirements |
| Lawful basis | Contract for account data; consent for prayer-request/testimony publication and push; legitimate interest for security logs |
| Minimisation | Phone optional; no address; no date of birth; no gender required |
| Consent records | `consent_given`, `consent_at`, version of notice accepted, stored per submission |
| Cookies | Analytics only if D-08 says yes; consent banner with **equal-prominence accept/reject** and no dark patterns (the reference app's consent screen is the anti-pattern) |
| DSR | Self-service export and delete; 30-day SLA; `data_subject_requests` audit table |
| Retention | Journal: until deleted. Prayer requests: 24 months after resolution. Testimonies: until withdrawn. Logs: 180 days. Audit: 2 years. Payments: 7 years (statutory) |
| Children | Under-13 use requires guardian consent for any submission; no profiles for minors; teen devotional content is public read-only |
| Processor register | Supabase (EU/US region choice documented), Vercel, Cloudflare, Resend, OneSignal, Sentry, Paystack, analytics provider |
| Transparency | Privacy notice, data map, sub-processor list, breach procedure with 72-hour notification path |
| NDPC | Assess whether registration as a data controller of major importance applies before public launch |
| Analytics | No journal content, no prayer text, no member names, no free-text fields; aggregate only |

---

## 8. Audit logging

Logged actions (append-only, `super_admin` read only, no edit/delete policy):

```
auth.login / auth.login_failed / auth.password_reset
devotional.create / update / publish / unpublish / delete
bible_plan.create / update / publish
sermon.create / update / publish / delete
hymn.create / update / delete
prayer_request.view / assign / update_status / export
testimony.approve / reject / publish / delete
event.create / update / publish / export_registrations
announcement.publish  ·  notification.campaign_send
user.role_grant / role_revoke / permission_change / account_delete
settings.update  ·  home_blocks.update
payment.webhook_received / subscription_activated / refund
```

Each row: actor, action, entity, diff (redacted for prayer/testimony bodies), IP hash, user agent, timestamp. Prayer-request `view` logging is deliberate: who read a member's confidential request must be answerable.

---

## 9. Backup, recovery, incident response

| Item | Plan |
|---|---|
| Backups | Supabase daily + PITR; weekly logical dump to R2 (encrypted), 8-week retention |
| Restore drills | Once per phase from Phase 2; the drill result is recorded, not assumed |
| Incident severity | S1 = private data exposure or entitlement compromise; S2 = outage; S3 = content error |
| S1 runbook | revoke keys → invalidate sessions → patch policy → identify scope from audit logs → notify per NDPA (72 h) → post-mortem in `DECISIONS.md` |
| Key rotation | Supabase keys, Paystack secret, R2 keys, VAPID, Resend — documented procedure, rotate on staff change |
| Monitoring | Sentry alerts on 5xx spikes and RLS errors (`42501`), auth-failure spike alert, cron failure alert |

---

## 10. Security acceptance checklist (Phase 10 gate)

- [ ] RLS enabled + forced on all user tables
- [ ] Deny tests written and green for every private/staff table
- [ ] No `service_role` reference in any client bundle (CI grep)
- [ ] All server actions assert a permission
- [ ] Cross-user access attempts return empty/denied (manual matrix)
- [ ] Signed URLs expire and cannot be replayed after revocation
- [ ] Webhook signature verification tested with a forged payload
- [ ] Entitlement cannot be granted by client state
- [ ] Rate limits verified under load
- [ ] Uploads reject wrong MIME, oversize and renamed binaries
- [ ] CSP has no `unsafe-eval`; nonce works in production
- [ ] Password reset and email verification single-use
- [ ] Audit log has no update/delete path for any role
- [ ] Export and delete verified end-to-end
- [ ] Secrets absent from repo history (gitleaks clean)
- [ ] Backup restore executed successfully and recorded
