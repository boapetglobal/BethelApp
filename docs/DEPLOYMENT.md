# BETHEL — Deployment (Vercel + Supabase)

> Repository: `https://github.com/IamAYB-me/bethel` (private)
> Build command `next build`, framework preset Next.js, Node 22.

---

## 1. Import the project into Vercel

1. Open <https://vercel.com/new> signed in as **boapetglobal@gmail.com**.
2. If `IamAYB-me/bethel` is not listed, click **Adjust GitHub App Permissions** and grant access to that repository.
3. Import it. Leave the defaults: framework **Next.js**, root directory `./`, build `next build`, install `npm ci`.
4. **Before clicking Deploy**, add the environment variables below.

## 2. Environment variables (Production + Preview)

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://hiqymalnqdzyhwwxhpoh.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | copy from `G:\BethelApp\.env.local` (the anon key is public by design) |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-vercel-domain>` — set after the first deploy, then redeploy |
| `NEXT_PUBLIC_CHURCH_TIMEZONE` | `Africa/Lagos` |

Do **not** add `SUPABASE_SERVICE_ROLE_KEY` yet: nothing in the app uses it, and a server key on a preview URL is unnecessary risk.

## 3. Supabase authentication URLs (required, else email links break)

Supabase → **Authentication → URL Configuration**:

- **Site URL**: `https://<your-vercel-domain>`
- **Redirect URLs**, add both:
  - `https://<your-vercel-domain>/**`
  - `http://localhost:3100/**`

Without this, registration confirmation and password resets redirect to `localhost` on a phone and fail.

## 4. First deployment

Click **Deploy**. When it finishes, copy the URL, set `NEXT_PUBLIC_SITE_URL` to it, and **Redeploy** so metadata and email links use the right origin.

## 5. Post-deploy checks (do these in order)

1. `/` loads and the greeting matches Lagos time.
2. `/bible/john/3` shows KJV text; switching to WEB still works (WEB text is not yet fit to publish).
3. `/login` → sign in with `bmx2050@yahoo.com`. If the password fails, use **Forgot password** — the reset link now routes through the Vercel domain.
4. `/admin` loads the dashboard (not the access screen).
5. Publish a test devotional, then delete or archive it.
6. Install the PWA on a phone (Android Chrome menu → Install; iOS Safari → Share → Add to Home Screen).
7. Submit a prayer request as a guest; confirm it appears in `/admin/prayer-requests`.

## 6. Custom domain (when ready)

Vercel → Project → **Domains** → add e.g. `app.ChristMissionAtBethel.org` and follow the DNS instructions. Then update:

- `NEXT_PUBLIC_SITE_URL` in Vercel
- Supabase **Site URL** and **Redirect URLs**
- Redeploy

## 7. Ongoing

- Every push to `main` triggers: CI (typecheck, lint, tests, build, secret scan) then a Vercel production deploy.
- Add repository secrets for CI builds: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- The RLS deny-suite runs only by manual workflow dispatch, against a **staging** project. Never point `STAGING_DATABASE_URL` at production.
- Rollback: Vercel → Deployments → previous deployment → **Promote to Production**. Database changes are forward-only; every migration has a rollback note.

## Known limitations before public launch

- WEB translation text is not fit to publish (source artefacts). KJV is clean.
- No rate limiting or Turnstile on the public prayer-request form yet.
- Reading plans, sermon media, events and courses are later phases.
- Logo mark still pending ministry approval for small icon sizes.
