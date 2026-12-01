# Re-audit V2 (cycle 2, final): functional, technical & security

Auditor: independent; I did not build this code or audit it before. Date: 2026-12-01. Target: the production build at `http://localhost:3000`
(`.next/BUILD_ID` 16:34:20, contents = commit `6515b12`; the UI shows the This week panel, batch close and due chip from that commit).
All engine probes ran against HEAD `6515b12`. **Note:** while I was auditing, someone else edited `src/core/settlement.ts`, `ThisWeek.tsx` and `LoopStepper.tsx`
in the working tree ("V2C N1"). Those edits are uncommitted, not in the build and not audited here.
Method: 8 scratch vitest probes through the public `src/core` workspace/settlement functions. Four Playwright scripts (Chromium, 1440×900 and 390×844)
cover own data W46–W48 across 5 statements, every sample, V1 migration (workspace built by the real V1 code from `git archive 73b1462`), two tabs,
XSS/CSV injection and a route crawl. I also used curl for headers and API abuse, and ran tsc, eslint, `npm test`, `npm audit` and `playwright --list`. Scripts and outputs: scratchpad `reaudit-v2c-tech/`.
Cleanup: I removed my 1 `@reaudit2c.test` interest row and 3 marked events. `interest.jsonl` is byte-identical to its pre-audit state (24 rows), and `events.jsonl`'s
pre-audit prefix is unchanged. My browser runs also logged 84 anonymous funnel events with no marker. I left them.

## Checks
| Check | Result | Evidence |
|---|---|---|
| tsc / eslint / unit tests | pass | exit 0 / exit 0 / 115/115 |
| `npm audit` / `playwright --list` | pass | 0 vulnerabilities / 14 tests listed (not run: they write screenshots into the repo) |
| Batch close (Overview "This week") | pass | W46–48, MR #1 closed: through Sun Nov 22 → "Marcus: Statement #2 closed through Nov 22, 2026" ($1,209.81); "Tasha: skipped (Needs review: 7 items to fix first)"; Tasha has 0 settlements in storage; #2 listed under Awaiting payment |
| Close guard with blockers | pass | Tasha (after fees & costs, 10 without cost): `aria-disabled`, "10 items need a cost before this week can close."; a forced click opens no dialog |
| Close → carry → pay (5 statements) | pass | #2 "Balance carried to #3", #3 → #4. Paying #1 after #2 closed is refused ("…carried into statement #2"). Σ remaining over closed statements = latest closing − paid (P3) |
| Closed statement exports add up | pass | MR #3 CSV: OPENING 1209.81 + Σ3 entries 487.90 = CLOSING 1697.71, which equals the UI detail and the PDF ("Closing balance owed $1,697.71", "Still to pay $1,697.71") |
| Two tabs | pass | A pays $100 on #4 → B shows Partially paid (pre-fill 1,583.71) without a reload; B pays the rest → A shows Paid $1,683.71 |
| Persistence / V1 migration | pass | reload keeps 4 closed statements. A V1 workspace loads with no warning: migrated rule, draft nets the V1 payout ($842.73 − $100 = $742.73), closes, survives a reload; re-import → "Everything in this file is already imported." |
| Imports, every sample (own data) | pass | W46 40+3; upper-snake 0 new / 43 dup; W46 again 43 dup; W47 34+4; W48 6+3, 1 dup tx skipped, "1 row in CAD (CAD 7.00)" set aside; spreadsheet 24; broken 4 + 3 rejected; Ledger and API each "can't be imported" with a reason and no Confirm; empty → "This file is empty."; .png → ".csv" message |
| Fees / currency / cost engine probes | pass | P5: net 88.80 = 100 − (8.00 + 3.20). Fee columns on refund rows ignored (−10 → −5.00 at 50%). CAD sale + CAD refund set aside, `usd` accepted. Cost `""`, `-`, `n/a` → unknown + blocker; `0.00`, `$0` → $0, no blocker |
| Refund after close uses the sale's rule | pass | P4: Tasha 60% closed, rule 90% from 11-30, refund 12-01 → −6.00 (60%), snapshot unchanged |
| Corrections posted once | pass | owner change on a line spread over 3 closed statements → one correction per statement (−39.28/+39.28/−39.28), none after closing; late refund in closed #1 → one −$14.00 correction |
| Route crawl | pass | 9 routes × 2 viewports: 200 (unknown consignor → empty state), /nope 404, no horizontal overflow, 0 page errors, 0 console errors |
| Headers | pass (HSTS added) | page + 404: HSTS `max-age=63072000; includeSubDomains`, CSP, XFO DENY, nosniff, Referrer-Policy, Permissions-Policy; `unsafe-inline` remains |
| API abuse | mostly pass | text/plain cross-site → 415, form → 415, evil/`null` Origin → 403, honeypot → 200 `position:0` not stored, chunked 50 MB → 413 after 2.8 MB (RSS 120 MB), metrics 404, `props.email` → 400. Gaps in mn-7 |
| XSS / CSV injection | pass | `<img onerror>` and `<script>` in titles and the consignor name: 0 `img[src=x]`, 0 dialogs. Closed CSV writes `'=HYPERLINK`, `'+cmd`, `'-2+3`, `'@SUM`, `'=1+2` |
| localStorage / secrets | pass | one key `livesplit.workspace.v1`; 0 "Synthetic Buyer", 0 `SHP-` (9 "buyer" hits are the listing title "buyer appreciation"); `git ls-files` secret scan clean; `.env*`, `.data/`, `.next/` ignored |

## Previous findings → status
| ID | Status | Evidence |
|---|---|---|
| MJ-1 undated refund repeated / dateless close | **Fixed** | UI: undated refund → draft #4 "Posted now … −$14.00", close offered through Sun Nov 29 or Tue Dec 1, closed; draft #5 "Nothing to close yet", no pending correction. P1: #1–#4 pending all 0, earlier snapshots unchanged. Side effect in n-1 |
| MJ-2 file lock misses corrected rows | **Fixed** (edge in n-2) | UI: refund dated 11-12 → correction −$14.00 on draft #5; Remove → "Order SYN-41017 … falls inside Marcus's closed statements … can't be removed". The undated file and W48 are also refused (P7, A5). Now locked even before the correction is closed (strict, acceptable) |
| mn-1 NOT FINAL per version | Fixed for missing cost | Overview, list, header, draft, close flow and ledger CSV all say 10. Gaps for other reasons in n-3 |
| mn-2 dead close button | Fixed, one residual | drafts always have an end date. Residual in n-1 |
| mn-3 periods off Whatnot weeks | **Open, now hurts batch close** | V1/W46 statement #1 can only end Wed Nov 11. Marcus W48 draft's only end is Tue Nov 24, so This week (Sundays only) never offers to close it in a batch |
| mn-4 future / invalid close dates | **Open** | P3: payout 2099-12-31 → close through 2099 allowed; `2026-13-45` is accepted by `recordPayout` and `closeStatement` (regex only, settlement.ts:402, workspace.ts:341), after which `statementsFor` throws "Invalid time value" for that consignor. UI date picker accepts a 2099 payment (stored), but offers no future close |
| mn-5 ISO dates / sentinel | Partly fixed | correction title "Correction to statement #1 (2026-11-09 – 2026-11-15)" (settlement.ts:314) and lock message "through 2026-12-01" (workspace.ts:157) still ISO; migrated version "Recorded Jan 1, 2000" |
| mn-6 oversized payment message | Open | 99,999,999,999 → "Enter an amount more than $0, like 120.00" |
| mn-7 limiter / PII / HSTS | Partly fixed | HSTS added; XFF no longer trusted (8 rotated → 8×429). **But** `x-real-ip` is trusted unconditionally (store.ts:53): 8 rotated values → 8×400, 0×429; `buckets` never pruned (store.ts:35). Event props: the value check (api.ts:54) misses an email as a **key** (`{"a@x.test":true}` → 200, stored), a fullwidth `＠`, and a phone as a number (`5551234567` → 200). An array body still gives "Please check the  field." (interest/route.ts:26) |
| mn-8 discard on schema failure | Open | storage.ts:12-14 still `removeItem` with no backup |
| mn-9 refund heuristic / first item | Open (documented) | acknowledgement still required at close |

## New findings
### Critical
None.
### Major
None. No closed snapshot changed in any probe or UI run. No normal flow produced a closing balance that disagrees with an independent sum.
### Minor
- **n-1 Undated-only and correction-only drafts end "today".** settlement.ts:330-331 (also makes `statementsFor` depend on the wall clock). The UI default is
  "Tue, Dec 1, 2026 **(latest sale)**" (DraftStatement.tsx:246) although nothing sold that day. If it is closed through today, next week's Mon–Tue sales arrive as a lump
  "Correction to statement #4" instead of sale lines (P1: a 12-01 sale → correction +6.03), and rules are locked until tomorrow. A correction-only draft after
  that gets end = tomorrow, and close fails with "can't be closed past 2026-12-01" until the next day (P7). Default to the last Sunday on or before the latest data.
- **n-2 MJ-2 edge: a lock through a cross-file match.** A refund dated 11-20 (inside closed #2) only counts once its sale arrives from another file. If that sale is
  completed after the closed period (12-01) and the correction has been closed in #3, removing the **sale** file is allowed (workspace.ts:147-153 checks only the removed file's own rows).
  The next draft then gets +$7.00, which reverses the refund correction (P6). The snapshot is unchanged. This needs a sale completed after its own refund.
- **n-3 NOT FINAL is missing on two surfaces for non-cost reasons.** When the reason is (a) a cost cleared on a closed line, which leaves an upper-bound correction, or (b) estimated
  fees under an after-fees rule: Overview, list, draft and close flow all say "Not final", but the consignor header "Balance owed" (StatementScreen.tsx:225,
  driven only by `linesMissingCost`) and the ledger CSV (export.ts:88) carry no NOT FINAL ($26.84 and $107.55 in my runs).
- **n-4 A payment not tied to a statement doesn't reduce a closed statement's "still to pay".** settlement.ts:366. P8: #2 still to pay $2,052.54, then an "advance" of
  $2,052.54 → #2 still shows $2,052.54 due and stays under Awaiting payment, while draft #3 already nets it (closing $487.90). Paying the pre-filled amount overpays.
  The form copy warns against this use. Statuses should net untied payments made after the close, or ask which statement the payment is for.

## Scores
**Functionality: 88/100 (cycle 1: 84).** Both Majors are fixed and verified in the UI and the engine. The weekly loop now runs cleanly over five statements:
batch close closes only ready consignors and names every skip with a reason, carried balances are never due twice, partial and full payments sync between tabs, and exports add up to the cent.
Every sample imports or is refused with guidance, and V1 workspaces migrate. Points off: periods still drift off Whatnot weeks (mn-3), which now keeps a
real consignor out of the batch close. "Today" period ends turn next week's sales into lumps (n-1). NOT FINAL is missing on the header and ledger CSV for non-cost reasons (n-3).
Untied payments leave a closed statement looking unpaid (n-4). The oversized-amount message is still wrong.

**Architecture & security: 88/100 (cycle 1: 86).** The core is still pure and testable, and the two engine invariants are now enforced by data (entry keys tie
undated and corrected rows to their snapshots) and pinned by unit tests (115). Zod sits at both boundaries, API hardening holds (415/403/413, honeypot, streamed cap),
HSTS is added, there is no XSS, CSV is formula-safe, there is no PII in storage, there are no secrets and 0 vulnerabilities. Points off: dates are validated by regex only, and an impossible date crashes
`statementsFor` (mn-4). `statementsFor` now reads the wall clock (n-1). The limiter is still spoofable through `x-real-ip` and grows without bound, and the PII filter on event props is
value-only (mn-7). A workspace that fails the schema is still discarded silently (mn-8). `unsafe-inline` remains.

## Financial-integrity verdict
**Closed statements are immutable in everything I tried.** That covers owner changes, cost edits, rule changes, late, undated and backdated refunds, re-imports, file removal attempts,
batch close and two tabs. Every closing balance I checked matched an independent sum (UI = CSV = PDF). **A payout is never due twice across closed statements**
(carry-forward plus refusal of payments against older statements). **Corrections are posted once per affected statement. Fees are never subtracted from net amounts. Currencies are never mixed
(CAD set aside). Unknown cost is distinct from $0. A refund after a close uses the sale's rule.** Cycle 1's MJ-1 and MJ-2 are closed.
Remaining exposure, all visible and none silent: (1) n-4, a closed statement can show money as still due after it was paid as an untied payment, which invites overpayment;
(2) n-2, a narrow cross-file case where removing data reverses a closed-period correction; (3) n-1, "through today" closes, which lump next week's early sales into
corrections (money right, lines less clear); (4) n-3, the header and ledger CSV can show an upper-bound balance without NOT FINAL; (5) the unverified refund
heuristic (mn-9). **Verdict: sound for a prototype handling real weekly payouts with the seller checking each statement.** Fix n-4 and n-3 before statuses and
balances are trusted without a human check.
