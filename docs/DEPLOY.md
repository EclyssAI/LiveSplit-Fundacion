# Deploy the public demo (owner steps)

Update 2026-12-02 (later): with the new token, Claude created the separate project `livesplit-demo` and a deployment
of commit `767a1ee` → **READY** at https://livesplit-demo-ki2rvjpdm-awua-d51709b5.vercel.app (free vercel.app domain;
Vercel marked this first deploy as `production`). The project has **Vercel Authentication** on (default): every route
redirects (302) to Vercel login, so only the owner's logged-in browser can open it. Automated tests against the URL were
run after the owner authorised a "Protection Bypass for Automation" secret (never committed; pass it as
`VERCEL_AUTOMATION_BYPASS_SECRET` with `E2E_BASE_URL=<url> E2E_PUBLIC_DEMO=1 npx playwright test --trace off`):
10 passed, 4 intentionally skipped; no console errors on desktop or mobile.

Earlier status: **BLOCKED_BY_DEPLOYMENT_ACCESS**. The Vercel API is reachable from the build session and
accepts the saved token for reading, but the account/token is **limited** (`limited: true`): creating a project,
uploading files and creating deployments all return `403 forbidden`. Nothing was deployed and no URL exists yet.

## Option A — GitHub integration (recommended, ~3 minutes, free)
1. vercel.com → **Add New… → Project** → Import Git Repository → `EclyssAI/LiveSplit-Fundacion`.
   Create a **new, separate project** (suggested name `livesplit-demo`); don't attach it to another project.
2. Framework: **Next.js** (auto-detected). Build command / output: defaults. Node 20+.
3. **Environment Variables** (Preview + Production):
   - `NEXT_PUBLIC_LIVESPLIT_PUBLIC_DEMO` = `1` → synthetic samples only, real uploads off, compatibility notice.
   - Do **not** set `LIVESPLIT_INTEREST_OPEN` / `NEXT_PUBLIC_LIVESPLIT_INTEREST_OPEN` (early-access list stays closed).
4. Deploy branch **`claude/amazing-davinci-nz5rg6`** (it becomes a Preview Deployment; you can set it as the
   production branch later). Use the free `*.vercel.app` URL. No domain, no card.
5. Send the Preview URL back to Claude; it will run the existing suite against it:
   ```bash
   E2E_BASE_URL=https://<preview-url> E2E_PUBLIC_DEMO=1 npx playwright test --trace off
   ```
   (If Deployment Protection is on, either share a bypass token or disable protection for the preview.)

## Option B — let Claude deploy
Replace the saved Vercel credential for `api.vercel.com` (environment settings → network secrets) with a token
created at vercel.com/account/tokens with **Full Account** scope (or scoped to the team that will own the project).
Claude then creates the project and the Preview via the REST API and verifies it.

## Plan / commercial use
- **Hobby is for personal, non-commercial use.** A Hobby preview is fine for your own inspection.
- Collecting leads or advertising the demo is commercial use → needs **Pro**. Check Settings → Billing: if a
  "Start Pro trial" (14 days) is offered, decide whether to start it — it requires your approval and Claude will not
  start it or add a card. The plan could not be read through the limited token.

## What the public build does
- Landing primary CTA "Try the live demo"; secondary "Get early access — $9.99/month" (planned price, nothing charged).
- Demo uses synthetic data only; uploading files is disabled; banner + hero say compatibility with real Whatnot files
  is still being validated.
- `/api/interest` returns 503 (closed); `/api/events` accepts events but stores nothing on Vercel (read-only FS);
  `/api/metrics` is 404 in production. No database, no external services, no secrets required.
- Ambiguous numbers stay non-final: unknown costs block closing (NOT FINAL); multi-item order refunds need an explicit
  acknowledgement recorded on the statement.
