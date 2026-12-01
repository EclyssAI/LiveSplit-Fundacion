# Re-audit V2 (cycle 1): functional, technical & security

Auditor: independent; I did not build this code. Date: 2026-12-01. Target: the production build at `http://localhost:3000`
(`.next/BUILD_ID` 11:49 = commit `1811ef0`). **Note:** commit `668d6a4` (16:14) landed during the audit. The server was not
rebuilt, so the UI results are for `1811ef0`. I re-ran every engine probe against HEAD `668d6a4`, and the results below say which build each one covers.
Method: my own Playwright scripts (Chromium 1440×900, reduced motion). They cover the demo loop, an own-data loop over 4 weeks, every sample, a V1
workspace produced by the real V1 code (`git archive 73b1462`), two tabs, XSS/CSV injection and a 46-button crawl. I also ran scratch vitest
probes on `src/core`, used curl for headers and API abuse, and ran tsc, eslint, `npm test`, `npm audit` and `playwright --list`. Scripts and outputs are in the scratchpad `reaudit-v2-tech/`.
Cleanup: I removed my 1 `@reaudit2.test` interest row and 1 marked event. `interest.jsonl` is byte-identical to its state before the audit (19 rows).
The browser runs also logged about 155 anonymous funnel events with no marker. I left them.

## Remediation of FINANCIAL_AUDIT_V2: verification
| Item | Result | Evidence |
|---|---|---|
| M1 carry-forward | **Fixed** | Own data: #1 shows "Balance carried to #2", remaining $0.00; only the latest shows still-to-pay. Engine: paying #1 after #2 closed → "Statement #1's balance was carried into statement #2. Record the payment against #2." |
| M2 closed refund rows lock file | **Partly fixed** | Removing w47 (refund in closed #2) → refused with a readable message. A refund that reached a closed statement **through a correction** is not protected (new **MJ-2**) |
| m1 no close into the future | Fixed in UI; engine hole | The UI offers only data dates. The engine limit includes payout dates: a payout mistyped as 2099-12-31 allows closing through 2099 (mn-4) |
| m2 no-rule blocker | Fixed (engine) | unit test "m2" passes. No UI path creates a version that starts after the sales (the first version always starts on 2000-01-01) |
| m3 undated refund | Fixed for the first draft only | It lands on the open draft. **After that draft is closed, it comes back on every later draft** (new **MJ-1**) |
| m4 tag lock | Fixed (engine) | `updateConsignor({tag})` with closed statements throws. The UI has no tag-edit control |
| m5 order-date lock | Fixed | probe: a sale placed 11-12 in closed #1 → a rule starting 11-09 is refused ("ordered on 2026-11-12") |
| m7 multi-item refund ack | Fixed | soft blocker shown; close disabled until "I've reviewed these warnings (1 item)" is ticked; closed #1 records "Refund applied to the first item… accepted for 1 item at close." |

## Checks
| Check | Result | Evidence |
|---|---|---|
| tsc / eslint / unit tests | pass | exit 0 / exit 0 / 112/112 at `1811ef0`, 113/113 at HEAD |
| `npm audit` / `playwright --list` | 0 vulns / 12 tests | the v2 loop e2e is listed (not run: it writes screenshots into the repo) |
| Close → pay partial → pay rest | pass | Marcus #2 closed at $1,209.81 → Closed; paid $500 → Partially paid, remaining $709.81 (pre-filled); paid the rest → Paid; draft #3 closing $0.00 |
| Payment validation | pass, one weak message | `abc`/`0`/`-5` → aria-invalid "Enter an amount more than $0, like 120." `99999999999` gives the same text (mn-6) |
| Rule versions / refusal | pass | Effective 11-10 inside closed #1 → "Statements through 2026-11-15 are closed, so a new split can start on 2026-11-16 at the earliest…", nothing saved; 3 stacked versions listed |
| NOT FINAL consistency | **fail in build, fixed at HEAD** | Build: Marcus → after-costs from 11-16. Overview, list, header, CSV and PDF say "16 need cost"; the draft has 7 blockers. Tasha after-costs → after-fees from 11-16: draft NEEDS_REVIEW with 2 blockers, but the account PDF/CSV carry **no NOT FINAL** at $253.50. HEAD probe: counts 2=2 and 7=7 (engine.ts:522-528). Needs rebuild and UI re-check |
| Close disabled with blockers | pass | `aria-disabled=true`, reasons "7 items need a cost before this week can close."; forced click opens nothing |
| Immutability (owner change) | pass | SYN-41017 → You: one correction −$173.91 "orders SYN-41017" on draft #2; closed #1 entries byte-identical (only an informational note added). After closing #2, draft #3 has no correction. Moving it back → +$173.91 once |
| Imports, every sample | pass | W46 40+3; upper-snake re-import 0 new / 43 dup; W46 re-import 0 new; W47 34+4; W48: dup tx LTX-700081 skipped with message, CAD 7.00 set aside and not summed; spreadsheet 24; broken 4 + 3 rejected with reasons; Ledger/API "can't be imported" with reason, confirm disabled; empty → "This file is empty."; .png → ".csv only" |
| Reconciliation | pass | "Ties out: $5,463.90 in the file = $5,463.90 here" after W46–W48 |
| Closed statement exports add up | pass | own #2: CSV OPENING 842.73 + Σ8 entries 1209.81 = CLOSING 2052.54 = UI `detail-closing` = PDF "Closing balance owed $2,052.54" |
| Two tabs | pass | A closes Tasha #1 → B shows it without reload; B pays 100 → A shows Partially paid (pre-fill 187.40); A pays 50 → both kept (150) |
| Persistence / V1 migration | pass | V1 workspace (no `rules`, payouts without `settlementId`) loads with no warning; the rule is migrated; the draft nets the old payout (742.73); close, pay and new version work; reload keeps everything; re-import of the V1 file → "Everything in this file is already imported." |
| Button crawl | pass | 46 buttons on 6 routes; "no effect" only for equal-length preset text (verified: 80/20 → Owed $2,230.95 + Undo), stepper scroll, Print, native file picker; 0 page errors in all runs |
| Headers | as before | CSP, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy on page/404/static. `unsafe-inline`, no HSTS |
| API abuse | pass | text/plain or form cross-site → 415; evil/`null` Origin → 403; honeypot → 200 `position:0`, not stored; declared 20 MB → 413; chunked 200 MB → 413 after 2.8 MB, RSS 117 MB; metrics 404 |
| XSS / CSV injection | pass | `<img onerror>`, `<script>` consignor, `<b>` show render as text: 0 `img[src=x]`, 0 dialogs. Closed, account and ledger CSVs prefix `'` on `=`,`+`,`-`,`@`,tab |
| localStorage / secrets | pass | keys `livesplit.workspace.v1`, `livesplit.demo`; no buyer names or shipment ids (the only "buyer" hits are a listing title); `git ls-files` scan clean; `.env`, `.data`, `.next` ignored |

## Findings
### Critical
None. No closed snapshot changed in any run, and no normal UI flow produced a wrong closing balance.

### Major
**MJ-1. An undated refund is posted again on every statement after the one it was closed in, together with an offsetting correction, forever.**
Repro (UI, own data): W46 → W47 → W48 with #1 and #2 closed. Import a Weekly file with one `Order Refund` row for SYN-41017, −20.00, and a blank
completed date. Draft #3 shows "Posted now … Refund −$14.00". Close #3. Draft #4 then shows "Correction to statement #3 … +$14.00" **and** the same
refund −$14.00 again. Closed #3 shows a pending correction. Its "Close statement #4 through" button has no date, and Confirm does nothing (no
error). Engine probe P2: the same happens on #3, #4 and so on. The balance stays right (+14 −14), but the consignor statement shows a refund
taken again each week, and the draft can never be closed. Cause: undated entries are never matched to the closed statement that holds them
(`src/core/settlement.ts:273`), and `inPeriod` keeps undated entries in every draft (`settlement.ts:320`). The UI's `close()` returns
silently when `periodEnd` is null (`src/components/app/DraftStatement.tsx:187-188`). Fix: exclude entries whose `adjustmentId`/`lineId`
already appear in a closed snapshot, and show a reason instead of a dateless close button. Still present at HEAD.

**MJ-2. The M2 file lock misses rows that reached a closed statement through a correction. Removing the file pays back a real refund.**
Repro (UI): own data with #2 closed through 11-19. Import a refund for SYN-41017 dated 11-12 (inside closed #2). Draft #3 gets a correction to #2.
Close #3. Import → Remove "late-refund-closed-week.csv" → "Removed…". Draft #4 then gets a correction **+$14.00** (closing 2,526.44 → 2,540.44).
The same happens for any backdated sale that arrived as a correction. Cause: correction entries carry no `lineId`/`adjustmentId`, and
`removeImport` checks only sale and refund entries (`src/core/workspace.ts:136-137`). Fix: store the source line and adjustment ids on correction
entries (or compare against the recomputed per-line entries), and lock those files too. Engine probe P6 confirms it at HEAD.

### Minor
- **mn-1 (fixed at HEAD, not in the build).** NOT FINAL counts came from the latest rule over all lines (`engine.ts:521` in the build). The account
  PDF/CSV could then present an upper-bound balance as final (Tasha $253.50 above), or overstate the count (16 vs 7). HEAD counts per version over open lines. Rebuild and re-verify the UI.
- **mn-2.** A draft that holds only a correction, payments or undated rows has no period end. The button reads "Close statement #N through" and
  does nothing. A correction after an owner or cost edit therefore can't be closed until the next import (`DraftStatement.tsx:187`).
- **mn-3.** Statement #1 can't end on the report's Sunday when the last sale was mid-week. W46's only option is "Wed, Nov 11", so #2 runs
  "Nov 12 – 19" and no longer lines up with Whatnot weeks (`settlement.ts:340-342`: Sundays are suggested only before the latest date).
- **mn-4.** `closeStatement` treats payout dates as data dates (`settlement.ts:394`). Probe P7: a payout dated 2099-12-31 → closed through
  2099, and rule changes locked until 2100. The UI can't reach this today. Also, `2026-13-45` passes the period regex.
- **mn-5.** Readability: refusal messages and correction titles use ISO dates ("2026-11-09 – 2026-11-15") where the UI uses "Nov 9"; the build's PDF
  shows "Rule from 2000-01-01" and the migrated version shows "Recorded Jan 1, 2000" (HEAD claims to fix sentinel dates). Malformed CSVs show raw
  parser text ("Unable to auto-detect delimiting character; defaulted to ','"). "1 row in CAD were set aside".
- **mn-6.** An oversized payment (99,999,999,999) is refused with "Enter an amount more than $0". A second correction posted after a revert lists no order ids.
- **mn-7 (open from V1).** The rate limiter trusts `X-Forwarded-For` (7 rotated values, 0 × 429) and never prunes `buckets`. Event `props` accept an email
  (`props.email` → 200, stored; I removed it). No HSTS; `unsafe-inline`. An array body → "Please check the  field."
- **mn-8.** A workspace that fails Zod on load is deleted (`src/lib/storage.ts:12-14`). With closed statements and payment history this is silent
  data loss after any schema drift. Keep the raw copy (e.g. `…v1.bak`) and offer an export.
- **mn-9 (documented).** The full/partial refund heuristic and first-item allocation are unverified. With the acknowledgement in place, the consignor
  item on a multi-item order is still not clawed back when the first item is the seller's.

## Scores
**Functionality: 84/100 (V1: 86).** The weekly loop is real and works end to end: drafts, blockers, close, carried balances, partial
and full payments, rule versions with clear refusals, corrections posted once, Ledger/API rejections with reasons, CAD segregation,
duplicate-tx skipping, idempotent re-import, two-tab sync and a genuine V1 workspace migrating cleanly. Exports add up to the cent. Points off:
two fix-completeness Majors in the settlement lifecycle (MJ-1, MJ-2); the dead close button for correction-only drafts; NOT FINAL disagreeing
between surfaces in the build that is running; weekly periods that drift off Whatnot weeks.

**Architecture & security: 86/100 (V1: 87).** The core is still pure and framework-free, with immutable snapshots, append-only rule versions,
Zod at both boundaries, readable errors from one `Result` path, and 113 unit tests. The API hardening holds (415/403/413, honeypot, streamed cap,
flat memory), with no XSS, formula-safe CSV everywhere, no PII in storage, no secrets and 0 vulns. Points off: two engine invariants are enforced
by convention rather than by data. Closed entries can't be traced back to undated or correction rows (MJ-1, MJ-2), and the close guard trusts payout
dates. Also: whole-workspace discard on schema failure, the V1 limiter/PII/HSTS items still open, and a fix merged into the tree but not into the build under test.

## Financial integrity statement
Closed statements did not change in any test: owner change, cost edit, rule change, re-import, removal attempts or two tabs. Through the
normal flows, every closing balance I checked matched an independent sum (UI = CSV = PDF), and carry-forward never shows the same money as due twice.
**Remaining ways to get a wrong or misleading payout number:** (1) **MJ-2.** Deleting a file whose rows reached a closed statement only through a
correction reverses a real refund or sale on the next statement. The change is visible as a correction, but it is wrong. (2) **MJ-1.** An undated
refund appears again on every later statement, offset by a correction. The balance is right, but the lines are wrong, and the draft can't be closed. (3)
In the running build only, the account PDF/CSV can show an upper-bound balance without NOT FINAL after a rule change away from "after costs" (fixed
at HEAD). (4) A mistyped future payout date lets the engine close into the future (not reachable from the UI). (5) The unverified refund heuristic
and first-item allocation can misstate a consignor share until real files confirm the format. Nothing changes a number silently once it is
closed. Until MJ-1 and MJ-2 are fixed, though, a closed statement's source data can still be removed, and the draft lines can be wrong.
