# Settlement rules — versioned splits and statement lifecycle

Implemented in `src/core/settlement.ts`, `src/core/workspace.ts` (changeRule, closeConsignorStatement, recordPayout),
`src/core/engine.ts` (ruleVersionFor, consignorShareAt). Tests: `tests/unit/settlement.test.ts`.
LiveSplit calculates and records; it never moves money. Not accounting or tax advice.

## 1. Rule versions
- A consignor's agreement is a list of **RuleVersion** records: `id, consignorId, consignorBps, base,
  costsConsidered, effectiveFrom, createdAt, note, supersedes`. Versions are **append-only**; nothing edits or
  deletes one. `Consignor.rule` only mirrors the latest version for display.
- **Which rule applies to a sale:** the latest version whose `effectiveFrom` ≤ the sale's **Order Placed date**
  (`Order Placed At UTC`, UTC day). If the order date is missing, the transaction-completed date is used.
  Ties are broken by `createdAt`. Rationale: the agreement in force when the item was sold governs it.
- **Refunds, reversals and corrections of a sale always use the sale's version.** A new rule never re-prices
  earlier sales.
- **Lock:** a new version must start **after the last closed statement period** of that consignor
  (default start = the day after it). Starting inside a closed period is refused with an explanation, so closed
  or paid weeks can never change silently. Before anything is closed, a version may start at the beginning.
- `costsConsidered` is true only for base "after fees and costs".

## 2. Entries (what moves a consignor's balance)
| Entry | Date that places it in a period | Amount |
|---|---|---|
| sale | transaction completed date (fallback: order date) | share of the sale with its rule version |
| refund | the refund row's completed date | change in share caused by that refund (negative), sale's rule |
| refund_reversal | the reversal/appeal row's date | change back (positive) |
| correction | posted in the next open statement | recomputed total of a closed period − its snapshot − corrections already closed for it |
Shares are rounded per sale (half away from zero); the seller keeps the rounding remainder.

## 3. Statement lifecycle
| State | Meaning | Kind |
|---|---|---|
| DRAFT | open period, everything needed is known | computed, not stored |
| NEEDS_REVIEW | open period with blockers | computed, not stored |
| CLOSED | snapshot stored, nothing paid against it yet | stored |
| PARTIALLY_PAID | 0 < payments recorded against it < closing balance | derived from payments |
| PAID | payments ≥ closing balance, or nothing was due (≤ 0) | derived |
Financial state is separate from **data completeness** (blockers / NOT FINAL reasons).

- **Period:** a draft starts the day after the last closed period (or at the first entry) and ends at a chosen date
  (suggested: each Sunday — Whatnot weeks are Monday–Sunday UTC — and the latest entry). Entries after the end
  stay for the next statement.
- **Opening balance** = previous statement's closing balance (0 for #1).
  **Closing balance** = opening + Σ entries in the period − payments recorded since the last close.
  Negative closing = consignor was overpaid → deduct from the next payout.
- **Payments** are recorded against a closed statement (outside LiveSplit, e.g. Zelle) and appear in the next
  statement's payments as well, which keeps the running balance continuous.
- **Carry-forward (audit V2-M1):** closing balances are cumulative. Once a later statement is closed, an earlier
  statement's unpaid part is *carried into it*: only the **latest** closed statement shows an amount still to pay and
  accepts payments; earlier ones show "balance carried to #N". The same money is never due twice.

## 4. Closing
- Blockers (must be resolved): **unknown item cost** under an "after fees and costs" rule (unknown ≠ $0 — set
  the cost, or set it to $0 explicitly), **undated** sale, **unrecognised status**.
- Also hard: a sale **ordered before the consignor's first rule version** (no agreement in force).
- Soft blockers (explicit acknowledgement, recorded on the statement): **estimated fees** where the split depends on
  fees; a **refund on a multi-item order** (applied to the order's first item — confirm it's the right one).
- A statement can't be closed past max(latest data date, today).
- Closing stores an immutable snapshot: period, opening, every entry (order ID, ledger transaction id, rule
  version id, %, base, amount), payments, closing balance and **copies of the rule versions used**.
- **Closed statements are never recomputed.** If data for a closed period changes later (cost edited, owner
  reassigned, a late-imported sale dated inside the period), the difference appears as a **correction** entry on
  the next statement, linked by `correctsSettlementId`, with the affected order IDs. It is posted once.
- Guards: a file whose sales **or refund/appeal rows** are in a closed statement can't be removed; a payment included
  in a closed snapshot can't be deleted; a consignor with closed statements can't be deleted or have its tag changed;
  a new rule version can't start on/before the latest **order date** of a closed sale (rules follow order dates,
  periods follow completion dates); an undated refund stays on the open statement (never back-dated).

## 5. Where "NOT FINAL" must show (UI contract)
Dashboard (overview), consignor list, statement (draft), statement CSV and PDF, and the close flow (button disabled
with the blocker list). Data: `ConsignorResult.linesMissingCost`, `Totals.profitComplete`, `DraftStatement.status /
blockers`, `StatementView.notFinal`.

## 6. Known limits
Blank `Transaction Currency` is read as USD (US marketplace assumption, documented; non-blank non-USD rows are
segregated). Refund full/partial detection relies on an unverified heuristic (see WHATNOT_DATA_CONTRACT.md); one consignor per
item; no reopening of closed statements (by design: corrections instead); browser storage only.
