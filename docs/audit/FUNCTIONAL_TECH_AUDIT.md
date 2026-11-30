# Functional, technical & security audit: LiveSplit prototype

Auditor: independent (did not build the app). Date: 2026-11-30. Scope: integration (UI ↔ engine ↔ storage ↔ API), build health, security.
Deep financial math is covered separately in `FINANCIAL_AUDIT.md`.

## Method
- **Target:** the production build already serving `http://localhost:3000` (`.next/BUILD_ID` 20:35:09). Note: commit `2d6eb79`
  (engine fixes, 20:42) landed *after* that build, so browser results reflect the pre-fix engine. Every UI finding below is in
  code that commit did not change, or in code that is still the same at HEAD (checked line by line).
- **Own Playwright scripts** (Chromium, 1440×900 and 390×844, `deviceScaleFactor: 1`), not the repo e2e suite: import matrix,
  manual mapping, financial-consistency checks, a button crawler (every visible button/link on 7 routes, clicked from a reset
  state, effect classified as nav/download/dialog/DOM/storage), persistence, reset, tampered storage, multi-tab, XSS and CSV injection.
- **curl** for headers and API abuse. **Static review** of `src/server`, `src/app/api`, `src/contracts`, `src/lib`, `src/core/{csv,mapping,normalize,export,schema}.ts`.
- **Tooling:** `tsc`, `eslint`, `vitest`, `playwright --list`, `npm ls`, `npm audit`, secret grep over `git ls-files`.
- **Cleanup:** removed the 16 `@audit.test` interest rows and the 2 marked events I created. `interest.jsonl` is back to its 6
  original (e2e) rows. My browser sessions also sent about 180 anonymous funnel events (random session ids, no marker), so I left them.
  One rate-limit bucket (`local`) returned 429 during testing; it reset after 60 s.

## Results: functional
| Check | Result | Evidence |
|---|---|---|
| File input (`setInputFiles`) and a real `drop` event (DataTransfer) | PASS | both reach the preview |
| Samples week46 / week47 / spreadsheet / broken | PASS | 40/34/24/4 accepted; broken file: 3 rejected with row-numbered reasons |
| Odd headers (`Ref, When, Thing, Bucks…`), 0 auto-matched | PASS | Confirm stays disabled; "Order ID is required." / "Sale price is required." |
| Same column picked for two fields | PASS | `Column "Ref" is mapped to both Order ID and Sale price.`, Confirm disabled |
| Empty file / .png / binary-as-.csv / one-line .txt | PASS | "This file is empty." / "Please upload a .csv file…" / "We couldn't find column headers…" |
| 6.3 MB file / 25,000 rows | PASS | "larger than 5 MB…" / "more than 20,000 rows. Split it by date range." |
| Re-import of identical file | PASS | "This week is already imported. 0 new rows added.", duplicates 3/37 |
| Re-import of the same file with **one mapping changed** | **FAIL** | 6 sales re-added as new: Sold $2,425 → $2,689 (see M1) |
| Split % change 60→50 | PASS | owed $287.40 → $239.50 (ratio 0.8333); 150 / −5 / "abc" rejected inline, owed unchanged |
| Split base select (3 options) | PASS | owed recalculates for each |
| Set cost (row), bulk cost, clear cost; −3 / "abc" | PASS | manual $10 replaces file $4.50 → kept −$5.50; invalid input flagged `aria-invalid`, not saved |
| Change owner (SYN-41003 → Tasha 60% gross) | PASS | kept $1,134.68 → $1,058.48 (−$76.20 = 60% × $127) |
| Add expense $25.50 / negative expense | PASS | kept −$25.50 exactly / "Enter an amount more than $0." |
| Record payout $12.34 / delete it / "abc" / 0 | PASS | balance −$12.34, then restored; invalid amounts rejected |
| Waterfall sums to "You kept" (6 states) | PASS | sum of rail rows = kept in every state, e.g. 213144 = 213144 |
| Statement owed − paid = balance | PASS | Marcus $2,052.54 − $842.73 = $1,209.81; Tasha $287.40 − 0 |
| Ledger CSV vs KPIs | PASS* | Sold/refund/fees/consignor columns equal the KPIs exactly; *see m9 |
| Statement CSV / PDF download | PASS | CSV parses (12 cols + BALANCE row); PDF starts `%PDF-`, contains "Tasha K. (sample)" |
| Export all statements | PASS | 2 sequential downloads (Marcus, Tasha) |
| Button crawler: 87 controls on 7 routes | PASS | 0 no-op; the only "no effect" items were already-active tabs or presets and Print |
| Persistence across reload | PASS | balance and split survive reload |
| Reset ("Clear workspace") | PASS* | workspace emptied; `livesplit.shopName` survives (m7) |
| `/app/consignors/<bad-id>`, `/%3Cscript%3E` | PASS | "This consignor isn't in your workspace…" + link back |
| Tampered localStorage (`{not json`, wrong shape, `__proto__`) | PASS | "We couldn't read your saved data, so we started fresh."; no prototype pollution |
| Schema-valid but inconsistent (ghost consignor in payout/override) | PASS | ignored; owner falls back to Auto |
| Two tabs editing | **FAIL** | tab B's save silently erased tab A's expense (M2) |
| Demo, then "Upload your CSV" from the banner | **FAIL** | real rows merged into sample workspace (M3) |
| Mobile 390 px, keyboard reach of "Choose file" | PASS | no horizontal overflow on 6 routes; Tab reaches the button |

## Results: technical
| Check | Result | Evidence |
|---|---|---|
| `npx tsc --noEmit` | PASS | exit 0 (at 0d0a2d0 and again at HEAD c0806a3) |
| `npx eslint .` | PASS | exit 0, no warnings |
| `npm test` | PASS | 59/59 at 0d0a2d0; 78/78 at HEAD (5 files). Earlier Vite "ESM in CJS config" warning was fixed by the rename to `.mts` |
| `npx playwright test --list` | 6 tests | 3 specs × {desktop, mobile}, one file. Thin coverage beyond the happy path |
| Routes (`.next`) | 7 pages + 3 API | `/`, `/app`, `/app/{import,sales,consignors,consignors/[id],settings}`, `/api/{interest,events,metrics}` |
| Bundle | **Weak** | the landing page loads a 606 KB (232 KB gzip) chunk containing pdf-lib (m5); about 1.15 MB of JS before compression |
| `npm ls --depth=0` | OK | 7 runtime deps, all used; 2 extraneous transitive packages in node_modules (`@emnapi/runtime`, `@img/sharp-wasm32`), not in package.json |
| `npm audit` | PASS | 0 vulnerabilities |
| Secret scan (git-tracked) | PASS | hits are docs and the `LIVESPLIT_METRICS_TOKEN` env read only; no keys or private keys |
| `.gitignore` | PASS | covers `.data/`, `.env*`, `.next/`, `*.tsbuildinfo`, `test-results/`; none of them are tracked |

## Results: security
| Check | Result | Evidence |
|---|---|---|
| Headers on `/`, `/app`, 404, static | PASS | CSP (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), XFO DENY, nosniff, Referrer-Policy, Permissions-Policy; no `X-Powered-By`. `script-src 'unsafe-inline'` (documented) and no HSTS (m8) |
| `/api/interest`: invalid JSON / 5 KB body / bad email / bad enum / GET | PASS | 400 / 413 / 400 "Enter a valid email address." / 400 / 405 |
| Extra fields (`isAdmin`, `__proto__`) | PASS | stripped; stored row has only schema fields; email lower-cased; idempotent (same position) |
| Honeypot filled | **FAIL** | 400 "Please check the website field." instead of a silent fake success (m1) |
| 6 rapid posts (same IP) | PASS | `200×5, 429` |
| Rate limit with a rotated `X-Forwarded-For` | **FAIL** | 8/8 accepted (m2) |
| 20 MB / 200 MB body | 413 but buffered | server RSS 161 MB → 550 MB after one 200 MB POST (m3) |
| `content-type: text/plain` cross-site simple POST | accepted | 200, row stored, no Origin check (m4) |
| `/api/events`: bad name / bad sessionId / 3 KB / nested props | PASS | 400 / 400 / 413 / 400 |
| `/api/events` personal data in props | accepted | `props.email="victim@…"` stored (m6) |
| `/api/metrics` in prod, no token / empty Bearer / "Bearer undefined" | PASS | 404 ×3 |
| XSS: item `<img src=x onerror=alert(1)>`, show `<script>`, consignor `<b>Evil</b><img…>`, tampered `<svg onload>` name | PASS | rendered as text, 0 `img[src=x]` in the DOM, 0 dialogs (`audit-tech-xss-as-text.png`) |
| CSV injection in the ledger export | PASS | `'=HYPERLINK(""http://x"")`, `'=cmd|…`, `'+SUM(1+1)`, `'@evil`, `'-2+3` |
| Buyer PII in localStorage after each sample import | PASS | no "Synthetic Buyer", no buyer state values |

## Findings
### Critical
None found.

### Major
**M1. Duplicate protection depends on the column mapping, so a re-import double-counts.** Repro: load the demo, open Import,
choose sample week 46, set *Sale price* to `ORIGINAL_ITEM_PRICE`, then Confirm. Result: "6 sales accepted", Sold $2,425 → $2,689,
consignors owed +$31.40, kept +$168. The tie-out shows only "Differs by $12.00"; nothing says these orders already exist.
The same happens with the odd-headers file re-imported with fewer columns mapped (3 new sales). Cause: the line id hashes the
*mapped* values `[orderId, sku, title, itemPrice, date, quantity]` (`src/core/normalize.ts:228`, unchanged at HEAD), so a
different date, price or title column (or a title edited to add `[TAG]`, which the product suggests) produces new ids.
Fix: warn or block when an Order ID (+SKU) already exists from another import, or include a raw-row hash of all columns.
Evidence: `audit-tech-double-import.png`.

**M2. A second tab silently overwrites the first.** Repro: open `/app/settings` in tabs A and B, add an expense in A, then
another in B. localStorage keeps only B's expense; A's is lost with no warning. Cause: the snapshot is read once and every
`setWorkspace` writes the whole in-memory copy, with no `storage` event listener (`src/lib/workspace-store.ts:61-83`).
Payouts and costs are at the same risk. Fix: listen for `storage` events and reload or merge, or keep a version counter and refuse stale writes.

**M3. Real uploads merge into the sample workspace.** Repro: click "Try the live demo", then the banner's "Upload your CSV"
(`src/components/app/AppShell.tsx:146-149`), then import your file. The overview then reports "44 sales across 6 shows", with sample
sales, sample consignors and sample payouts mixed into the user's own totals. `commit()` does not handle demo mode
(`src/lib/workspace-store.ts:172-182`). The banner still says "Nothing here is a real seller", which is now false. Fix: on the first
non-sample import in demo mode, offer "Start fresh with your file" (clear first).

### Minor
- **m1. The honeypot is broken.** `website: z.string().max(0)` (`src/contracts/api.ts:16`) rejects a filled honeypot with a
  400 that names the field, so `if (website) return {ok:true}` (`src/app/api/interest/route.ts:29`) never runs and bots learn the trap.
- **m2. The rate-limit key trusts client `X-Forwarded-For`** (`src/server/store.ts:48`): any client can rotate it on `next start`.
  Each spoofed value adds an entry to `buckets`, which is never pruned. It is safe only behind a proxy that overwrites the header (Vercel does).
- **m3. Request bodies are fully buffered before the size check** (`req.text()` in `src/app/api/interest/route.ts:13` and
  `events/route.ts:9`). Fix: check `content-length` or read the stream with a cap.
- **m4. No Origin or content-type check** on POST routes. A cross-site `text/plain` form can add waitlist rows (CSRF-style list pollution).
- **m5. pdf-lib ships on every page, the landing page included.** The `@/core` barrel re-exports `export.ts`
  (`src/core/index.ts:8`), and landing components import from it. Fix: `await import("pdf-lib")` inside `statementToPdf`.
- **m6. `/api/events` props accept any string ≤ 80 chars**, so "no personal data accepted" (API_CONTRACT) is not enforced. Use a per-event props allowlist.
- **m7. Reset leaves `livesplit.shopName`** (`resetWorkspace`, `src/lib/workspace-store.ts:184`).
- **m8. No HSTS header** (`next.config.ts`). Fine on localhost; add it, or rely on the host, before deploying.
- **m9. Exports are incomplete for reconciliation.** The ledger CSV writes "cost missing" instead of the counted profit and omits
  tips, expenses and adjustments, so its profit column ($1,027.11) can't be reconciled to "You kept" ($2,131.44). The statement CSV writes
  unknown cost as `0.00` (`src/core/export.ts:65`) and has no consignor name. Neither file has a UTF-8 BOM, so Excel garbles "−".
- **m10. The PDF period prints "Nov 9?-?19".** The thin spaces from `formatPeriod` (`src/components/app/format.ts:19`) become `?`
  (`src/core/export.ts:90`). Non-Latin consignor names become `???`.
- **m11. UX gaps.** Mapping is not remembered for files with the same headers (every re-import of a custom file needs manual mapping
  again). The Overview "Export ledger CSV" is not tracked (`OverviewScreen.tsx:171`). An array body returns "Please check the  field." (`interest/route.ts:24`).
- **m12. Aggregates can exceed safe-integer precision.** Each amount is capped at `Number.MAX_SAFE_INTEGER`, but totals are not
  (tampered or absurd input showed Sold $180,143,985,097,175.84). Fix: add a sane per-amount ceiling.
- **m13. Test coverage gaps.** There are 6 e2e tests, all on the happy path; none covers mapping edits, tampered storage, multiple tabs, or API abuse.

## Scores
**Functionality: 78/100.** Every route and every one of 87 controls does something real. Import errors are specific and readable.
Mapping validation is correct and blocks bad input. UI figures are internally consistent everywhere I checked: the waterfall sums,
owed − paid = balance, exports match the KPIs, and split, cost, owner, expense and payout changes produce the exact expected deltas.
Persistence, reset, bad ids and corrupted storage are handled gracefully. Points off: three plausible flows give wrong numbers
without a clear warning (M1 remapped re-import, M2 two tabs, M3 demo plus real data), and exports don't reconcile to "You kept" (m9).

**Architecture & security: 80/100.** The design is clean: a framework-free engine; one store; Zod at every trust boundary
(localStorage, API); no `dangerouslySetInnerHTML`; a strict CSP and headers; formula-safe CSV; no PII in storage or telemetry
payloads; 0 vulnerabilities; no secrets; correct `.gitignore`; tsc, eslint and unit tests all green. Points off: the anti-abuse layer
is weaker than SECURITY.md claims (broken honeypot, spoofable and unbounded rate-limit keys, unbounded body buffering, no Origin
check). pdf-lib is bundled into the landing page. `unsafe-inline` scripts and no HSTS (both known). Thin e2e coverage.

Screenshots (`docs/audit/screenshots/`): `audit-tech-manual-mapping.png`, `audit-tech-double-import.png`, `audit-tech-xss-as-text.png`,
`audit-tech-statement.png`, `audit-tech-tampered-storage.png`, `audit-tech-mobile-sales.png`.
