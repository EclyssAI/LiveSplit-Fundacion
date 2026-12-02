# TOTAL AUDIT: ShowSplit public demo

Independent auditor · 2026-12-02 · https://showsplit-demo.vercel.app (Vercel production) · repo commit `3337029`.
Method: curl (headers, status, API probes), Playwright/Chromium at 1440x900 and 390x844, axe-core 4 (WCAG 2 A/AA) on
9 routes, `pdftotext` on downloaded exports, grep of 18 JS chunks (1.0 MB). No data-storing form was submitted; one
anonymous `landing_view` event was posted to `/api/events` to confirm behaviour.

## Checklist

| Area | Check | Result | Evidence |
|---|---|---|---|
| Access | `/`, `/app`, `/app/import`, `/app/sales`, `/app/consignors`, `/app/settings`, `/privacy`, `/terms` load without login | PASS | All 200, 0.13–0.30 s; no Vercel auth redirect |
| Access | Statement route | PASS (note) | `/app/consignors/<id>` renders after demo load; id is per-browser, so a cold deep link shows "This consignor isn't in your workspace" (the shareable entry is `/app?demo=1&open=marcus`) |
| Access | `/brand/og.png`, `/icon.svg` | PASS | 200 image/png 90 KB 1200x630 RGB; 200 svg with `<title>ShowSplit</title>` |
| Access | Old alias `livesplit-demo.vercel.app` | FAIL | Serves the same site publicly (same etag `7ede7984…`), no redirect; deployment URL `livesplit-demo-ki2rvjpdm-…` also public |
| Security | Headers | PASS | CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`; script-src has `'unsafe-inline'`), HSTS 2y incl. subdomains, XFO DENY, nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy camera/mic/geo/payment off |
| Security | `/api/metrics` | PASS | 404 "Not found" |
| Security | `/api/interest` closed | PASS | POST/DELETE → 503 "list isn't open yet" for same-origin JSON, cross-site and text/plain alike; GET 405. Closed check runs before origin checks, so refusal is by closure |
| Security | `/api/events` validates, stores nothing | PASS | valid → 200 `{ok:true}`; cross-site → 403; text/plain → 415; email in props → 400; `appendRecord` no-ops when `VERCEL=1` (src/server/store.ts:12-15) |
| Security | Secrets in client JS | PASS | 0 hits for secret/bypass/Bearer/sk_/NEON/DATABASE_URL; "VERCEL"/"token" hits are SDK/framework code only; "livesplit" only in storage keys + env-var name |
| Brand | Name in UI, titles, meta | PASS | 0 "LiveSplit" in rendered text/alt/aria/title on 9 routes; titles "… — ShowSplit"; og/twitter title+site_name ShowSplit |
| Brand | OG/Twitter image URL | FAIL | `og:image` and `twitter:image` = `https://livesplit-demo.vercel.app/brand/og.png` (no `metadataBase`, Next falls back to the Vercel project domain) |
| Brand | Exports | PASS | `showsplit-ledger.csv`, `statement-2-marcus-r-sample.pdf/.csv`; PDF header "ShowSplit", producer "ShowSplit prototype"; 0 "livesplit" in PDF/CSV |
| Brand | Logo desktop + mobile, favicon | PASS (note) | `logo.svg` alt "ShowSplit" renders 158x32 desktop, 138x28 mobile; `/icon.svg` linked; `/favicon.ico` 404 |
| Honesty | Primary CTA exactly "Try the live demo" | PASS | Hero link → `/app?demo=1`; mobile header shows "Try it with sample data" |
| Honesty | Early-access CTA wording | PASS | "Get early access — $9.99/month" + "planned price. Nothing is charged, and the early-access list is closed"; link only scrolls to `#pricing`, no form |
| Honesty | Compatibility notice, uploads off | PASS (note) | Hero + `/app/import` notice; drop handler disabled. In-app banner text is `hidden sm:block`, so mobile shows only "Sample data" |
| Honesty | No invented testimonials/stats/logos | PASS | None found on landing; numbers are labelled sample |
| Honesty | Not-affiliated disclaimer | PASS | Hero bullet, footer on every page, FAQ, PDF footer, OG image |
| Honesty | FAQ/hero claims vs demo | FAIL | FAQ "Which files work? The weekly orders report CSV from Whatnot Seller Hub…" stated as fact; "Uploading works wherever your browser can pick a file"; hero "Upload your Weekly Orders Report…"; Overview empty state "Upload CSV" |
| Honesty | Privacy/terms vs behaviour | PASS (note) | Synthetic data, local storage, sessionStorage id, no cookies (0 cookies after full flow), events endpoint stores nothing: all match. No operator identity/contact ("will be published") |
| Honesty | NOT FINAL when costs unknown | PASS | Split → "After fees and item costs": "Needs review / Not final: 7 items need a cost", "Unknown is not $0", Close #2 button disabled |
| Flow | Landing → demo → This week → batch close (both viewports) | PASS | Modal "Close 2 statements through Sun, Nov 22?" → "2 statements closed"; Marcus #2 $1,209.81, Tasha #1 $287.40 |
| Flow | Statement with late refund | PASS | SYN-41013 −$39.28 "Late refund… at that sale's split"; 842.73 + 1,209.81 − 842.73 = 1,209.81 reconciles; waterfall sums to $2,136.04 |
| Flow | Export PDF/CSV | PASS (note) | Both download on desktop and mobile, identical CSV; PDF refund line shows "Base $0.00" and type "Refund" (not "late refund from #1") |
| Flow | Split version | PASS | "Save new version" → rule history + text updated, closed #1 unchanged |
| Flow | Console errors | PASS | 0 errors/warnings across both flows and 9 routes |
| Flow | Internal links | PASS | 23 internal hrefs all 200; no external links |
| A11y | axe WCAG A/AA | PASS (2 minor) | 1 `definition-list` on `/app/consignors`; 1 transient `color-contrast` on hero demo figure (not reproducible on reload). 0 images without alt, 1 h1 per page, skip link present |
| A11y | Focus visible on CTAs | FAIL | "Try the live demo" focus = 2px **white** outline, offset 2px, on page bg rgb(236,239,243) (~1.15:1): practically invisible. "Get early access" ring is dark: OK |
| A11y | Key text contrast | PASS | CTA white on #172131; notes rgb(95,107,124) on #ECEFF3 ≈ 4.7:1 |
| Perf | First load | PASS | `/`: TTFB 227 ms, FCP 488, DCL 473, load 807, JS 254 KB transferred (13 files). `/app`: DCL 348, load 734, JS 291 KB (18 files) |
| Marketing | URL + name in LAUNCH_PACK | PASS (note) | All links `https://showsplit-demo.vercel.app?src=…`, 0 "LiveSplit"; header still says "(working name, no rebrand)" |
| Marketing | Pack claims vs product | FAIL | V1 + checklist say "Close all ready statements through Sun, Nov 15"; live default is **Sun, Nov 22**. V2 says "Export PDF/CSV"; buttons read "Statement #2 PDF/CSV" and only appear after close |
| Marketing | Funnel measurable | UNVERIFIED | `/api/events` stores nothing on Vercel; custom events rely on Vercel Web Analytics `track()` (plan-dependent; Hobby is personal/non-commercial per docs/DEPLOY.md) |

## Findings

### Critical
None. No secrets, no data collection, no charge, no broken core flow.

### Major
1. **OG/Twitter image points to the old `livesplit-demo.vercel.app` domain.** Every social share exposes the old name and
   breaks if the alias is removed. Fix: `metadataBase: new URL("https://showsplit-demo.vercel.app")` in
   `src/app/layout.tsx` (or rename the Vercel project/production domain), redeploy, re-check with a card validator.
2. **Old alias still live, no redirect.** Two public URLs with the same content (old brand in the URL, split analytics).
   Fix: remove the `livesplit-demo.vercel.app` domain or 308-redirect it to showsplit-demo (Vercel Domains → Redirect).
3. **Compatibility stated as fact in FAQ/hero.** "Which files work? The weekly orders report CSV from Whatnot Seller Hub"
   and "Uploading works wherever…" contradict "compatibility is still being validated / uploads off". Fix: when
   `PUBLIC_DEMO`, answer "Designed for the Weekly Orders Report; compatibility with real files is still being validated,
   so uploads are off in this demo"; hero "Upload" → "From your Weekly Orders Report…"; hide "Upload CSV" in Overview empty state.
4. **Primary CTA focus ring invisible** (white outline on light page). WCAG 2.4.7. Fix: use `outline-color: var(--ink)`
   (or a dark+white double ring) for dark buttons on light surfaces.
5. **LAUNCH_PACK scripts don't match the live UI** ("through Sun, Nov 15" vs default Nov 22; "Export PDF/CSV" labels).
   The pack's own rule says the UI wins; recorded clips would show different text. Fix: update V1, V2 and §7 checklist.
6. **Funnel success signals may be unmeasurable.** `/api/events` keeps nothing; Vercel custom events depend on plan, and
   advertising on Hobby is outside its terms (DEPLOY.md). Fix: confirm plan/Web Analytics custom events in the dashboard
   before Day 1, or fall back to page views per `?src=`.

### Minor
7. Mobile in-app banner hides the compatibility sentence (`hidden sm:block`, AppShell.tsx:151). Show a short version.
8. PDF/CSV refund line: "Base $0.00" and plain "Refund"; add "late refund, sale on statement #1" as in the UI.
9. Rule text "70% of sale price minus refunds and platform fees" is ambiguous; UI's "70% of each sale, worked out on…" is clearer; reuse it in exports.
10. `/favicon.ico` 404 (minor for some clients); add one. `script-src 'unsafe-inline'` in CSP (acceptable for now).
11. No operator identity/contact on /privacy and /terms ("will be published"); add before any promotion.
12. axe: `definition-list` structure on `/app/consignors` rows; "4 shows" vs 3 named + "Unassigned show".
13. LAUNCH_PACK header "(working name, no rebrand)" is stale; storage keys `livesplit.*` visible in DevTools (not user-facing).

## Resumo executivo (pt-BR)
1. O demo público do ShowSplit está no ar, abre sem login em todas as rotas e o fluxo principal funciona em desktop e celular.
2. Fechamento em lote, extrato com reembolso tardio, PDF/CSV, nova versão de split e NOT FINAL funcionam; zero erros no console.
3. Segurança ok: cabeçalhos completos, /api/metrics 404, lista de early access fechada (503), eventos não são gravados, sem segredos no JS.
4. Nenhum "LiveSplit" visível na interface, títulos, PDFs ou CSVs; logo e imagem OG (1200x630) corretos.
5. Problema 1: a imagem de compartilhamento (OG/Twitter) aponta para o domínio antigo livesplit-demo.vercel.app.
6. Problema 2: o domínio antigo continua público e sem redirecionamento; recomendo redirecionar ou remover.
7. Problema 3: o FAQ afirma que o arquivo do Whatnot "funciona" e que upload "funciona", contradizendo o aviso de compatibilidade.
8. Problema 4: o foco de teclado no botão "Try the live demo" fica praticamente invisível (acessibilidade).
9. O LAUNCH_PACK cita "Sun, Nov 15" e "Export PDF", mas o demo mostra "Sun, Nov 22" e "Statement #2 PDF"; ajustar antes de gravar.
10. Antes de divulgar: confirmar plano Vercel/medição de eventos e publicar contato do responsável em Privacy/Terms. Nada crítico.

## Remediation (Product Lead, 2026-12-02) — deployed b89b262
| Major | Status |
|---|---|
| 1 og/twitter image on old alias | Fixed: `metadataBase` → https://showsplit-demo.vercel.app (verified in live HTML) |
| 2 old alias public | Fixed: livesplit-demo aliases deleted and project domain switched; livesplit-demo.vercel.app → 404 |
| 3 FAQ contradicted demo notice | Fixed: FAQ states uploads are off and compatibility is being validated (verified live) |
| 4 invisible focus ring on primary CTA | Fixed: explicit ink focus outline on Button |
| 5 launch pack text vs live UI | Fixed: "Sun, Nov 22", "Statement #2 PDF" |
| 6 funnel measurement | Vercel Web Analytics script live (200); funnel events sent as custom events (available on Pro; re-check if the trial lapses to Hobby). /api/events still stores nothing by design |
Minors: see list above; not addressed in this pass.
