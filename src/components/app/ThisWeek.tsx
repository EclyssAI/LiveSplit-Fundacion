"use client";
import Link from "next/link";
import { useState } from "react";
import type { ConsignorResult, ConsignorStatements, Ledger, Workspace } from "@/core";
import { Button, cn, Dialog, displayMoney, MoneyValue, Pill, Select } from "@/components/ui";
import { actions, statementsOf } from "@/lib/workspace-store";
import { formatDate, formatRange, plural, weekdayOf } from "./format";
import { BalanceValue, ruleShort } from "./shared";
import { awaitingPayment, blockerItems, LoopSummary, StatusPill } from "./statement-ui";

type Readiness = { ready: true; number: number; closing: number } | { ready: false; reason: string };

interface BatchResult {
  id: string;
  name: string;
  outcome: "closed" | "skipped" | "failed";
  message: string;
}

/**
 * Can this consignor's draft be closed through `through` in a batch? Only when the draft has something in
 * that period, the date is one of the engine's suggested ends, and there are no blockers at all (soft
 * ones need an explicit acknowledgement on the consignor's page). Counts and engine values only.
 */
function readiness(stThrough: ConsignorStatements, through: string | null): Readiness {
  const d = stThrough.draft;
  if (!through) return { ready: false, reason: "Nothing to close" };
  if (!d.entries.length) {
    return { ready: false, reason: d.periodStart && through < d.periodStart ? `Statement #${d.number} starts ${formatDate(d.periodStart, { year: false })}` : "Nothing to close" };
  }
  if (!d.suggestedEnds.includes(through)) {
    return {
      ready: false,
      reason:
        d.periodStart && through < d.periodStart
          ? `Statement #${d.number} starts ${formatDate(d.periodStart, { year: false })}`
          : `Statement #${d.number} can't end on ${formatDate(through, { year: false })}`,
    };
  }
  if (d.blockers.length) {
    const hard = d.blockers.some((b) => !b.acknowledgeable);
    return {
      ready: false,
      reason: hard ? `Needs review: ${plural(blockerItems(d), "item")} to fix first` : "Estimated fees to accept on its page first",
    };
  }
  return { ready: true, number: d.number, closing: d.closingBalance };
}

/**
 * Overview "This week" panel (audit V2 M5): every consignor's draft status, open balance and statements
 * awaiting payment, plus one action that closes every ready statement through the same Sunday.
 */
export function ThisWeek({ workspace, ledger }: { workspace: Workspace; ledger: Ledger }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [results, setResults] = useState<BatchResult[] | null>(null);

  const rows = ledger.consignors.map((cr) => ({ cr, st: statementsOf(workspace, ledger, cr.consignor.id) }));
  // Period ends offered: Sundays (Whatnot weeks run Monday–Sunday UTC) from any open draft, latest first.
  const ends = [...new Set(rows.flatMap(({ st }) => (st.draft.entries.length || st.draft.payouts.length ? st.draft.suggestedEnds : [])))].sort().reverse();
  const sundays = ends.filter((d) => weekdayOf(d) === "Sun");
  const options = sundays.length ? sundays : ends;
  const through = picked && options.includes(picked) ? picked : (options[0] ?? null);
  const plan = rows.map(({ cr, st }) => ({ cr, st, r: readiness(through ? statementsOf(workspace, ledger, cr.consignor.id, through) : st, through) }));
  const ready = plan.filter((p) => p.r.ready);
  const awaiting = rows.flatMap(({ st }) => awaitingPayment(st).map((s) => ({ s, name: st.consignor.name, id: st.consignor.id })));
  const throughLabel = through ? `${weekdayOf(through)}, ${formatDate(through, { year: false })}` : "";
  // Without a Sunday to offer, the latest data date is used; say so instead of implying a full week.
  const throughSuffix = through && !sundays.length ? " (latest sale)" : "";

  function closeAll() {
    if (!through) return;
    const out: BatchResult[] = plan.map(({ cr, r }) => {
      const name = cr.consignor.name;
      const id = cr.consignor.id;
      if (!r.ready) return { id, name, outcome: "skipped", message: r.reason };
      const res = actions.closeStatement(id, through);
      return res.ok
        ? { id, name, outcome: "closed", message: `Statement #${r.number} closed through ${formatDate(through)}` }
        : { id, name, outcome: "failed", message: res.error };
    });
    setConfirming(false);
    setResults(out);
  }

  return (
    <section aria-labelledby="week-title" className="rounded-md border border-ink bg-surface" data-testid="this-week">
      <div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h2 id="week-title" className="type-heading text-xl">
            This week
          </h2>
          <p className="mt-0.5 text-base text-ink-2">
            {ready.length
              ? `${plural(ready.length, "statement")} ready to close through ${throughLabel}. `
              : through
                ? `Nothing ready to close through ${throughLabel}. `
                : "Nothing open to close. "}
            {awaiting.length ? `${plural(awaiting.length, "closed statement")} awaiting payment.` : "No closed statement awaiting payment."}
          </p>
        </div>
        {through ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            {options.length > 1 ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="week-through" className="text-sm type-label">
                  Through
                </label>
                <Select id="week-through" value={through} onChange={(e) => { setPicked(e.target.value); setResults(null); }} data-testid="week-through" className="min-w-[15rem]">
                  {options.map((d) => (
                    <option key={d} value={d}>
                      {weekdayOf(d)}, {formatDate(d)}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
            <Button
              variant="primary"
              aria-disabled={ready.length === 0 || undefined}
              aria-describedby="week-close-help"
              onClick={() => {
                if (!ready.length) return;
                setResults(null);
                setConfirming(true);
              }}
              data-testid="batch-close"
              className="h-auto min-h-10 w-full !whitespace-normal py-2 text-center sm:w-auto"
            >
              Close all ready statements through {throughLabel}
              {throughSuffix}
            </Button>
          </div>
        ) : null}
      </div>
      <p id="week-close-help" className="sr-only">
        {ready.length ? `Closes ${ready.map((p) => p.cr.consignor.name).join(", ")}.` : "No consignor's statement is ready to close through this date."}
      </p>

      {results ? (
        <div role="status" className="border-b border-line bg-sunken px-4 py-3 sm:px-6" data-testid="batch-results">
          <p className="type-label text-ink">
            {plural(results.filter((x) => x.outcome === "closed").length, "statement")} closed
            {results.some((x) => x.outcome !== "closed") ? `, ${results.filter((x) => x.outcome !== "closed").length} not` : ""}.
          </p>
          <ul className="mt-1 flex flex-col gap-0.5 text-base">
            {results.map((x) => (
              <li key={x.id} data-testid="batch-result" data-outcome={x.outcome} className={cn(x.outcome === "failed" ? "text-negative" : x.outcome === "closed" ? "text-ink" : "text-ink-2")}>
                <span className="type-label">{x.name}</span>: {x.outcome === "skipped" ? `skipped (${x.message})` : x.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul className="flex flex-col">
        {plan.map(({ cr, st, r }) => (
          <WeekRow key={cr.consignor.id} cr={cr} st={st} r={r} throughLabel={throughLabel} />
        ))}
      </ul>

      <div className="border-t border-line px-4 py-4 sm:px-6" data-testid="awaiting-payment">
        <h3 className="type-heading text-lg">Awaiting payment</h3>
        {awaiting.length === 0 ? (
          <p className="mt-1 text-base text-ink-2">Every closed statement is paid.</p>
        ) : (
          <ul className="mt-2 flex flex-col">
            {awaiting.map(({ s, name, id }) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line py-2.5 first:border-t-0 first:pt-0">
                <div className="min-w-0">
                  <Link href={`/app/consignors/${id}#history`} className="type-label text-ink underline-offset-4 hover:underline">
                    {name}, statement #{s.number}
                  </Link>
                  <p className="text-sm text-ink-3 tnum">{formatRange(s.periodStart, s.periodEnd)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={s.status} />
                  <span className="text-right">
                    <MoneyValue cents={s.remaining} tone="consignor" />
                    <span className="block text-sm text-ink-3">still to pay</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={`Close ${plural(ready.length, "statement")} through ${throughLabel}?`}
        description="Closed statements never change; later changes appear as corrections on the next statement."
        actions={
          <>
            <Button onClick={() => setConfirming(false)}>Keep editing</Button>
            <Button variant="primary" onClick={closeAll} data-testid="batch-confirm">
              Close {plural(ready.length, "statement")}
            </Button>
          </>
        }
      >
        <dl className="rounded-sm border border-line px-4 py-2 text-base">
          {ready.map(({ cr, r }) =>
            r.ready ? (
              <div key={cr.consignor.id} className="flex justify-between gap-4 py-1">
                <dt className="text-ink-2">
                  {cr.consignor.name}, #{r.number}
                </dt>
                <dd className="type-figure">{displayMoney(r.closing)}</dd>
              </div>
            ) : null,
          )}
        </dl>
        {plan.length > ready.length ? (
          <p className="text-sm text-ink-2">
            Not included: {plan.filter((p) => !p.r.ready).map((p) => `${p.cr.consignor.name} (${p.r.ready ? "" : p.r.reason})`).join("; ")}.
          </p>
        ) : null}
      </Dialog>
    </section>
  );
}

function WeekRow({ cr, st, r, throughLabel }: { cr: ConsignorResult; st: ConsignorStatements; r: Readiness; throughLabel: string }) {
  return (
    <li
      data-testid="overview-consignor"
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 border-t border-line px-4 py-3 first:border-t-0 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)_auto] md:items-start"
    >
      <div className="min-w-0">
        <Link href={`/app/consignors/${cr.consignor.id}`} className="type-label text-ink underline-offset-4 hover:underline">
          {cr.consignor.name}
        </Link>
        <p className="text-sm text-ink-3">
          {ruleShort(cr.consignor)}, {plural(cr.itemsSold, "item")}
        </p>
        <div className="mt-1.5">
          <LoopSummary st={st} showNotFinal={cr.linesMissingCost === 0} />
        </div>
      </div>
      <p className="col-span-2 row-start-2 text-sm md:col-span-1 md:col-start-2 md:row-start-1 md:pt-0.5" data-testid="week-ready" data-ready={r.ready ? "true" : "false"}>
        {r.ready ? (
          <span className="inline-flex items-center gap-1.5 text-ink">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className="text-ink">
              <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Ready: #{r.number} through {throughLabel}
          </span>
        ) : (
          <span className="text-ink-3">{r.reason}</span>
        )}
      </p>
      <div className="col-start-2 row-start-1 flex flex-col items-end gap-1 text-right md:col-start-3">
        <BalanceValue cents={cr.balance} />
        <p className="text-sm text-ink-3">open balance</p>
        {cr.linesMissingCost > 0 ? (
          <Pill kind="incomplete" data-testid="overview-not-final">
            Not final: {cr.linesMissingCost} need cost
          </Pill>
        ) : null}
      </div>
    </li>
  );
}
