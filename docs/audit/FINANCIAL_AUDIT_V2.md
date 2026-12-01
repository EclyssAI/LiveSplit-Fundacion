# Financial audit v2 — settlement engine (independent re-computation)

Date: 2026-12-01 · Auditor: independent (did not write the engine) · Scope: `docs/SETTLEMENT_RULES.md`,
`docs/WHATNOT_DATA_CONTRACT.md`, `docs/architecture/FINANCIAL_RULES.md` vs `src/core/{engine,settlement,normalize,mapping,workspace,export}.ts`.
Synthetic data only. Not accounting advice.

## Method
1. **Independent reference** (`ref.py`, Python stdlib, integer cents, `python3 -I`), written from the three spec documents only —
   no engine function was ported. It parses Weekly Orders Report CSVs by documented header names and implements: rule version = latest
   `effectiveFrom` ≤ order-placed UTC day (fallback completed day, ties by `createdAt`); per-sale share rounded half away from zero;
   refund/reversal deltas with the sale's rule; full-vs-partial heuristic (cumulative debit ≥ sale net ⇒ full); periods by completed
   date; opening/closing balances; payments "since the last close"; corrections = recomputed − snapshot − closed corrections; blockers.
2. **Shared inputs**: `gen.py` builds 19 scenarios (Weekly Orders CSVs in the fixture header format + operation scripts). Scenarios
   13–14 use `fixtures/*w46/w47/w48*.csv` as-is.
3. **Engine run**: `engine-audit.test.ts` drives the real `src/core` through the same scripts (vitest with a config in the scratch dir;
   nothing was added to the repo). `compare.py` diffs **every leaf value**: 1,892 compared, 16 differ, all in three spec-gap probes
   (P2, P4 and the removeImport probe in #12). Existing suite: 104/104 tests pass.
Artifacts: `/tmp/claude-0/-home-user-LiveSplit-Fundacion/ab8fdc49-0052-509f-a288-9b6c73b8a002/scratchpad/audit-v2/`.

## Scenario results (cents unless shown as $)
| # | Scenario | Figure | Independent | Engine | Match |
|---|---|---|---|---|---|
| 1 | Rule change after paid #1 (60%→70%) | change from 11-05 / 11-08 / via updateConsignor | refused ×3 | refused ×3 | yes |
| 1 | | default start; A2 (placed 11-10) @70% | 2026-11-09; 3098 | 2026-11-09; 3098 | yes |
| 1 | | A3 placed 11-08, completed 11-10 → keeps 60% | 1051 | 1051 | yes |
| 1 | | A4 placed on effective day; A5 no placed date (completed used) | 603; 1850 | 603; 1850 | yes |
| 1 | | draft #2 opening / payments / closing | 5328 / 5328 / 6602 | same | yes |
| 2 | Full refund after close, rule since raised | JD refund delta (60% kept) / closing | −5328 / −5328 | same | yes |
| 2 | | gross-base 50% (since 90%): debit 35.34 = net ⇒ full | −2000 | −2000 | yes |
| 3 | Partial refunds | −20.00 on net 88.80 @60% / extra −0.05 | −1200 / −3 | same | yes |
| 3 | | gross base: −10.00 partial; −20.00 then −15.34 (crosses net ⇒ full) | −500; −1000, −1000 | same | yes |
| 4 | Duplicate import | 2nd import accepted/dup; draft closing unchanged | 0/4; 6079 | 0/4; 6079 | yes |
| 5 | Overlapping exports (shared tx ids) | file B: accepted/adj/dup; same tx id, different content | 1/1/2; skipped | same | yes |
| 5 | | closed #1; draft (R9 −600, A3 +1586) closing | 5779; 6765 | same | yes |
| 6 | Unknown cost, after fees & costs 50% | close | refused (missing_cost) | refused | yes |
| 6 | | draft status / share C1 upper bound / CSV says NOT FINAL | NEEDS_REVIEW / 4440 / yes | same | yes |
| 6 | | cost cleared after close → correction + blocker | +1275, NEEDS_REVIEW, NOT FINAL | same | yes |
| 7 | Cost $0 (file `0.00` and manual 0) | C3 share; C1 share; blockers | 1322; 4440; none | same | yes |
| 8 | Rounding | 3 × 33.33% of 10.00 (sum per sale, not 1000) | 333 ×3 = 999 | 999 | yes |
| 8 | | 50% of 0.03 (1.5¢) / of 0.05 (2.5¢) / 33.33% of 0.15 | 2 / 3 / 5 | same | yes |
| 8 | | 66.67% of 10.76 then partial refund 3.33 | 717, −222 | same | yes |
| 9 | Owner reassigned after paid close | linked correction to #1 / draft closing (overpaid) | −5328 / −5328 | same | yes |
| 9 | | close #2: closing / status; draft #3 re-posts? | −5328 / PAID; no | same | yes |
| 9 | | moved back → correction (posted once) / closing | +5328 / 0 | same | yes |
| 10 | No association | unmatched refund / other (−3.40 +4.00 −5.99) / USD tips / CAD rows | 1500 / −539 / 300 / 2 set aside | same | yes |
| 11 | Partial payment (10.00 paid before close) | #1 closing; status after 20.00 / +23.28 / +5.00 | 4328; PARTIALLY_PAID / PAID / PAID | same | yes |
| 11 | | draft closing after over-payment; #2 closing/status | −500; −500 / PAID | same | yes |
| 12 | Snapshot immutability | `JSON.stringify(settlements)` equal after all mutations | equal (spec) | equal ×3 | yes |
| 12 | | backdated sale (completed 11-06) → correction to #1 | +2120 | +2120 | yes |
| 13 | Demo: Marcus #1 (70% after fees) | closing / status | 84273 / PAID | same | yes |
| 13 | Marcus draft #2 after w47 | 7 sales + refund SYN-41013 (full, 70%) | +124909, −3928 | same | yes |
| 13 | | opening / period / payments / closing | 84273 / 120981 / 84273 / 120981 | same | yes |
| 13 | Tasha draft #1 (60% gross) | 7 entries / closing | 28740 | 28740 | yes |
| 13 | Seller level | tips / other (Shipping Charge) | 4500 / −340 | same | yes |
| 14 | w48 | SYN-41013 appeal → reversal; refund shipping −5.99 | +3928; seller other −939 | same | yes |
| 14 | | Marcus draft #2 closing; Tasha closing; dup tx; CAD tip | 169771; 33540; 1 skipped; set aside | same | yes |

Hand checks: Marcus #1 = Σ round(0.7 × net) over 9 MR sales = 842.73 (incl. 29.995 → 30.00); SYN-43006 590.69 × 70% = 413.48.

## Integrity probes (public workspace functions)
| Probe | Closed snapshot changed? | Result |
|---|---|---|
| `setCost` on a closed line (after fees & costs) | no (byte-identical) | correction +12.75 posted once; draft NEEDS_REVIEW/NOT FINAL — OK |
| `setOwner` away / back | no | −53.28 then +53.28, each posted once — OK |
| `changeRule` / `updateConsignor({rule})` inside closed period | no | refused — OK |
| `removeImport` of a file with sales in a closed statement | no | refused — OK |
| `removeImport` of a file whose only rows are refunds in a closed statement | no | **allowed** — see M2 |
| `removePayout` of a payment in a snapshot | no | refused — OK |
| `removeConsignor` with closed statements | no | refused — OK |
| `updateConsignor({tag})` rename | no | all tagged history moves to the seller: correction −74.48 — see m4 |
| `commitImport` backdated / overlapping / duplicate | no | backdated → correction; shared tx ids skipped — OK |
| Close the same period twice | no | refused — OK |
| Corrections double-posted | — | no: after closing, pending = 0 and the next draft does not repeat it |
| Payments double-counted closed vs draft (running balance) | — | no (#11) |
| Payments double-counted across closed statements ("still to pay") | — | **yes** — see M1 |
| Fees subtracted from net amounts | — | no: fee columns on a refund row are ignored; non-sale rows are taken as written (P5) |
| Currencies summed together | — | no: CAD sale and tips set aside (#10, #14); blank currency treated as USD (m6) |

## Findings
### Critical
None. Every required figure matches the independent computation, and no public function changed a closed snapshot.

### Major
**M1 — A carried-forward balance shows as "still to pay" on more than one closed statement.** Spec §3 (SETTLEMENT_RULES.md:36,
43–46) defines PARTIALLY_PAID/PAID per statement against its own closing balance. That closing balance already includes the previous
statement's unpaid remainder. Implemented at `src/core/settlement.ts:312-317`; the UI pre-fills payments from it
(`src/components/app/StatementHistory.tsx:32,61`). Input (P6): #1 closes at 53.28 and 20.00 is paid against #1; a 26.55 sale; #2 closes at
59.83. Result: #1 shows remaining 33.28 **and** #2 shows remaining 59.83, so "still to pay" totals 93.11 while the true balance is 59.83.
Paying each pre-filled amount marks both PAID and leaves the consignor **overpaid by 33.28** (draft closing −33.28). The running
balance stays correct, but the status and remaining amounts mislead the seller. The reference model shows the same, so the spec needs
fixing as well as the code.

**M2 — `removeImport` lets you delete a file that a closed statement depends on.** `src/core/workspace.ts:133-134` checks only the
file's sale lines (`e.lineId`). Refund and reversal rows from that file are not checked. Input (#12): close #2 containing refund `RR`
(−6.00) imported from its own file, then `removeImport` that file. The engine allows it (reference: refused per §4 "a closed
statement's file can't be removed"). The snapshot stays byte-identical, but its source rows are gone and the next draft gets a +6.00
correction that pays back to the consignor a refund that really happened.

### Minor
- **m1** `closeStatement` accepts any future end (`settlement.ts:352-355`). Closing through 2099-12-31 succeeds. Every later sale then
  appears only as a lump correction (+26.55 in P1), and `changeRule` is locked until 2100-01-01. Add a check `periodEnd ≤ max(latest entry, today)`.
- **m2** No version in force: `ruleVersionFor` falls back to the earliest version (`engine.ts:126-127`). Input (P2): consignor added
  `effectiveFrom 2026-11-10`, sale placed 11-03 → 60% applied (53.28). The spec has no rule for this; a blocker would be safer. The UI
  does not pass `effectiveFrom` to `addConsignor` today.
- **m3** An undated refund row takes the sale's date (`settlement.ts:141`), so it lands as a correction to the closed #1 (−6.00)
  instead of a refund entry on the draft. Same amount, weaker traceability (no order ID on the entry). Spec blockers cover undated sales only.
- **m4** Renaming a tag (`workspace.ts:229-250`) is unguarded. It moves all tagged closed history to the seller (correction −74.48 in #12)
  with no confirmation.
- **m5** The rule lock compares `effectiveFrom` with completed-date periods, but rule selection uses the placed date. A sale completed
  inside a closed period but placed after it (bad data) is re-priced at the new rate through a correction (P3: +79.92 at 90%).
- **m6** A blank `Transaction Currency` is treated as USD (`normalize.ts:144`); the w46 fixture refund row is blank. Undocumented
  assumption.
- **m7** (documented risks) The full/partial refund heuristic is unverified (`engine.ts:169`). Refunds attach to the order's first
  item (`engine.ts:414`): if that item is the seller's, a consigned item in the same order is never clawed back.

## Not covered
Estimated-fee acknowledgement path (Weekly report always has fees), PDF content, UI rendering, persisted-workspace tampering.

## Verdict
**Arithmetic: sound.** On all 14 required scenarios and the demo, the engine matches an independent implementation of the spec
exactly. That covers rule versioning by placed date, rounding per sale, refund deltas with the sale's rule, payments, corrections posted
once, and currency segregation. Closed snapshots stayed byte-identical through every public mutation tested.
**Integrity: not yet sufficient for real payouts.** M1 misstates what is due on closed statements and invites double payment. M2 breaks
the documented guard that protects a closed statement's source data. Fix both (M1 also in the spec) before trusting statuses and
remaining amounts with real money.

## Remediation (Product Lead, 2026-12-01)
| Finding | Status | Change | Regression test (tests/unit/settlement.test.ts) |
|---|---|---|---|
| M1 carried balance due twice | Fixed | only the latest closed statement has `remaining`; older → `carriedTo`; payments against older statements refused; spec updated | "M1: an unpaid balance…" |
| M2 file with closed refund rows removable | Fixed | entries keep `adjustmentId`; removeImport checks sales and refund rows | "M2: a file whose refund rows…" |
| m1 close into the future | Fixed | periodEnd ≤ max(latest data, today) | "m1" |
| m2 no rule in force | Fixed | hard blocker `no_rule_in_force` | "m2" |
| m3 undated refund back-dated | Fixed | undated refunds stay on the open statement | "m3" |
| m4 tag rename moves closed history | Fixed | tag locked once statements are closed | "m4" |
| m5 order-date vs completed-date lock | Fixed | rule start must be after the latest order date of closed sales | "m5" |
| m6 blank currency = USD | Documented + fixture fixed | SETTLEMENT_RULES §6; refund rows now carry USD | — |
| m7 refund on multi-item order | Mitigated | soft blocker `refund_allocation` requiring acknowledgement; heuristic itself still needs real data | "m7" |
Unit tests 104 → 112, all passing.
