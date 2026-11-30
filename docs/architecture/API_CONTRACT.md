# API & integration contract

Two contracts exist: (A) the in-browser engine API the UI calls, (B) three small HTTP routes.
Types live in code — `src/core/types.ts`, `src/contracts/api.ts` — and are the source of truth.

## A. UI ↔ engine (client-side)
Import from `@/lib/workspace-store` only (plus types/formatters from `@/core`).

```ts
const { ready, workspace, ledger, isDemo, storageWarning } = useWorkspace();
// ready=false during SSR/hydration → render a skeleton, never "empty state".

await startDemo();                        // loads synthetic week 46 + 2 sample consignors + 1 payout
const pv = await loadSample("week47");    // or "week46" | "spreadsheet" | "broken" → Result<ImportPreview>
const pv = await previewFile(file);       // Result<ImportPreview>: { parsed{headers, rows, errors}, detected{mapping, ignoredHeaders, missingRequired, confidence} }
const out = commit(pv.value, mapping);    // Result<ImportOutcome>: { batch{accepted, adjustments, duplicates, rejected}, issues[] }
resetWorkspace();

actions.addConsignor({ name, tag, rule: { consignorBps, base } });
actions.updateConsignor(id, { rule });    // recalculation is automatic: ledger updates synchronously
actions.removeConsignor(id);
actions.setOwner([lineId], consignorId | "self" | null /* null = back to auto */);
actions.setCost([lineId], cents | null);
actions.addExpense({ label, amount, show }); actions.removeExpense(id);
actions.recordPayout({ consignorId, amount, date: "YYYY-MM-DD", note }); actions.removePayout(id);
actions.updateSettings({ estimateMissingFees, feeModel });
actions.removeImport(importId);
// Every action returns Result: { ok: true } | { ok: false, error: "human readable" } — show error inline.
```

Reading results (`Ledger`):
- `ledger.totals` (+ `ownTotals`, `consignedTotals`): gross, refunds, fees{commission, processing, feeTax, other, total}, feesEstimated, sellerShipping, netAfterFees, tips, otherAdjustments, unmatchedRefunds, itemCosts, expenses, consignorShare, estimatedProfit, **profitComplete**, ownLinesMissingCost, cancelledLines, refundedLines, orders, lines.
- `ledger.lines[]`: LineResult (owner, ownerSource, excluded, fees, feeSource, refundFromAdjustments, netAfterFees, cost, costSource, splitBase, consignorShare, sellerProfit|null, issues).
- `ledger.byShow[]`, `ledger.consignors[]` (owed, paid, balance (<0 = clawback), payouts, lines), `ledger.adjustments[]`, `ledger.reconciliation` {available, fileTotal, computedTotal, difference, mismatchedLines}, `ledger.issues[]` (code, severity, row, message), `ledger.feeSourceSummary`.

Formatting & export helpers from `@/core`: `formatMoney`, `parseMoney` (for cost/payout inputs → cents; `undefined` = invalid), `percentToBps`, `bpsToPercentString`, `FIELD_LABELS`, `CANONICAL_FIELDS`, `REQUIRED_FIELDS`, `validateMapping`, `ledgerToCsv(ledger, ownerName)`, `statementToCsv(consignorResult)`, `statementToPdf(consignorResult, meta)` → `Uint8Array`, `BASE_LABELS`, `DEFAULT_FEE_MODEL`, `SELF_OWNER`, `NO_SHOW_LABEL`, `DEMO_FILES`.

Rules for the UI: never compute money; display `feeSource=estimated` and `profitComplete=false` explicitly; show issue messages verbatim; every mutating control must call an action.

## B. HTTP routes (Node runtime)
All bodies JSON, ≤ 4 KB, validated with Zod; unknown fields stripped; errors are `{ ok:false, error }`.

### POST /api/interest
Request `InterestRequest`: `{ email, sellerType: cards_tcg|sports_breaks|vintage_clothing|sneakers|coins|general|other, consigns: yes|no|sometimes, plan: monthly_9_99|annual_99|just_curious, website: "" (honeypot), source? }`
Responses: `200 {ok:true, position}` · `400 {ok:false, error:"Enter a valid email address."}` · `413` · `429` (5/min/IP).
Idempotent per email. Stored locally in `.data/interest.jsonl`. No payment, no card.

### POST /api/events
Request `EventRequest`: `{ name: EventName, sessionId: /^[a-z0-9]{8,40}$/, props?: Record<string, string|number|boolean> }`
`200 {ok:true}` · `400` · `413` · `429` (120/min/IP). Anonymous; no personal data accepted.
Event names: landing_view, cta_demo_click, demo_started, sample_loaded, csv_uploaded, mapping_confirmed, split_rule_changed, statement_viewed, export_csv, export_pdf, pricing_view, pricing_cta_click, interest_submitted.

### GET /api/metrics
`MetricsResponse` {counts, uniqueSessions, interest{total, byPlan, bySellerType, consigns}}. Available in dev; in production returns 404 unless `LIVESPLIT_METRICS_TOKEN` is set and sent as Bearer.
