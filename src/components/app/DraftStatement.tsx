"use client";
import { useState, type FormEvent } from "react";
import { parseMoney, type ConsignorStatements, type StatementBlocker } from "@/core";
import { AffixInput, Button, ButtonLink, buttonClasses, cn, Dialog, displayMoney, Pill, Select, useToast } from "@/components/ui";
import { actions } from "@/lib/workspace-store";
import { formatDate, formatRange, plural, weekdayOf } from "./format";
import { EntriesTable, StatusPill, SumRow } from "./statement-ui";

/** Missing cost: unknown (empty) is not $0. Save a typed cost, or set $0 explicitly. */
function CostFix({ b }: { b: StatementBlocker }) {
  const toast = useToast();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = `cost-${b.lineId}`;

  function save(cents: number) {
    const r = actions.setCost([b.lineId], cents);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setError(null);
    toast({ message: `Cost saved for ${b.orderId}: ${displayMoney(cents)}` });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (value.trim() === "") {
      setError("Cost is still unknown. Enter what you paid, or use Set $0 if it cost nothing.");
      return;
    }
    const cents = parseMoney(value);
    if (cents === null || cents === undefined || cents < 0) {
      setError("Enter an amount like 12.50.");
      return;
    }
    save(cents);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5" aria-label={`Cost for ${b.orderId}`}>
      <label htmlFor={inputId} className="sr-only">
        Item cost for {b.title}
      </label>
      <div className="flex items-center gap-2">
        <AffixInput
          id={inputId}
          prefix="$"
          placeholder="Unknown"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="h-9 w-24 sm:w-32"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-err` : undefined}
          data-testid="blocker-cost-input"
        />
        <Button type="submit" size="sm" data-testid="blocker-save-cost">
          Save cost
        </Button>
        <Button size="sm" variant="quiet" onClick={() => save(0)} data-testid="blocker-set-zero">
          Set $0
        </Button>
      </div>
      {error ? (
        <p id={`${inputId}-err`} role="alert" className="text-sm text-negative">
          {error}
        </p>
      ) : null}
    </form>
  );
}

/** Soft blockers (acknowledgeable): estimated fees, and any other warning the engine lets you accept. */
export function ackLabel(soft: StatementBlocker[]): string {
  const fees = new Set(soft.filter((b) => b.code === "estimated_fees").map((b) => b.lineId)).size;
  const all = new Set(soft.map((b) => b.lineId)).size;
  if (fees === all) return `I accept estimated fees for ${plural(fees, "item")}.`;
  return `I've reviewed these warnings (${plural(all, "item")})${fees ? `, including estimated fees for ${plural(fees, "item")}` : ""}.`;
}

function Blockers({ hard, soft, ack, onAck }: { hard: StatementBlocker[]; soft: StatementBlocker[]; ack: boolean; onAck: (v: boolean) => void }) {
  const onlyFees = soft.every((b) => b.code === "estimated_fees");
  return (
    <section id="draft-blockers" aria-labelledby="draft-blockers-title" className="scroll-mt-24 rounded-sm border border-warning/40 bg-warning-soft/50" data-testid="draft-blockers">
      <h3 id="draft-blockers-title" className="flex flex-wrap items-center gap-2 border-b border-warning/30 px-4 py-3 type-heading text-lg text-ink">
        Before this week can close
        <Pill kind="incomplete">Not final</Pill>
      </h3>
      {hard.length ? (
        <ul className="flex flex-col divide-y divide-warning/20">
          {hard.map((b) => (
            <li key={`${b.code}-${b.lineId}`} data-testid="blocker" data-code={b.code} className="grid gap-3 border-l-[3px] border-l-warning px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
              <div className="min-w-0">
                <p className="text-base text-ink">
                  <span className="type-label">{b.title}</span> <span className="order-id whitespace-nowrap text-sm text-ink-2">{b.orderId}</span>
                </p>
                <p className="text-sm text-ink-2">{b.code === "missing_cost" ? "No cost yet. Unknown is not $0: enter what you paid, or set $0 if it cost nothing." : b.message}</p>
              </div>
              {b.code === "missing_cost" ? (
                <CostFix b={b} />
              ) : b.code === "no_rule_in_force" ? (
                <a href="#split" className={buttonClasses("secondary", "sm")}>
                  Add a split rule
                </a>
              ) : (
                <ButtonLink href="/app/sales?review=1" size="sm">
                  Check in Sales
                </ButtonLink>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {soft.length ? (
        <div className={cn("flex flex-col gap-2 px-4 py-3", hard.length > 0 && "border-t border-warning/30")}>
          <label className="flex cursor-pointer items-start gap-3 text-base text-ink">
            <input
              type="checkbox"
              checked={ack}
              onChange={(e) => onAck(e.target.checked)}
              className="touch-target mt-1 size-4 shrink-0 accent-[var(--color-ink)]"
              data-testid="ack-estimated"
            />
            <span>{ackLabel(soft)} The acknowledgement is recorded on the closed statement.</span>
          </label>
          <details className="pl-7 text-sm text-ink-2" open={!onlyFees || undefined}>
            <summary className="cursor-pointer type-label text-ink">Which items</summary>
            <ul className="mt-1 flex flex-col gap-1.5">
              {soft.map((b) => (
                <li key={`${b.code}-${b.lineId}`} data-testid="soft-blocker" data-code={b.code}>
                  <span className="order-id">{b.orderId}</span> {onlyFees ? b.title : b.message}
                </li>
              ))}
            </ul>
          </details>
        </div>
      ) : null}
    </section>
  );
}

export function DraftStatement({
  st,
  ack,
  onAck,
  onPeriodEnd,
  onClosed,
  numberOf,
  onOpenStatement,
}: {
  st: ConsignorStatements;
  ack: boolean;
  onAck: (v: boolean) => void;
  onPeriodEnd: (end: string | null) => void;
  onClosed: (number: number) => void;
  numberOf: (id: string) => number | null;
  onOpenStatement: (n: number) => void;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const d = st.draft;
  const last = st.closed[st.closed.length - 1];
  const hard = d.blockers.filter((b) => !b.acknowledgeable);
  const soft = d.blockers.filter((b) => b.acknowledgeable);
  const empty = d.entries.length === 0 && d.payouts.length === 0;
  const missingCost = new Set(hard.filter((b) => b.code === "missing_cost").map((b) => b.lineId)).size;
  const otherHard = new Set(hard.filter((b) => b.code !== "missing_cost").map((b) => b.lineId)).size;
  const softItems = new Set(soft.map((b) => b.lineId)).size;

  const reasons: string[] = [];
  if (empty) reasons.push("There's nothing to close in this period.");
  if (missingCost) reasons.push(`${plural(missingCost, "item")} need${missingCost === 1 ? "s" : ""} a cost before this week can close.`);
  if (otherHard) reasons.push(`${plural(otherHard, "item")} need${otherHard === 1 ? "s" : ""} checking before this week can close.`);
  if (softItems && !ack)
    reasons.push(
      soft.every((b) => b.code === "estimated_fees")
        ? `Accept the estimated fees for ${plural(softItems, "item")} to close.`
        : `Review the warnings for ${plural(softItems, "item")} and tick the box to close.`,
    );
  const end = d.periodEnd;
  // The engine always gives a draft an end date (also for correction-only / undated drafts); guard anyway.
  if (!empty && !end) reasons.push("This statement has no end date yet. Import a dated report to set one.");
  const blocked = reasons.length > 0;
  const endLabel = end ? formatDate(end) : "";
  const ends = end && !d.suggestedEnds.includes(end) ? [...d.suggestedEnds, end] : d.suggestedEnds;
  const latest = d.suggestedEnds[d.suggestedEnds.length - 1];

  function close() {
    if (!end) {
      setCloseError("This statement has no end date yet. Import a dated report to set one.");
      return;
    }
    const r = actions.closeStatement(st.consignor.id, end, { acknowledgeEstimatedFees: ack });
    if (!r.ok) {
      setCloseError(r.error);
      return;
    }
    setCloseError(null);
    setConfirming(false);
    toast({ message: `Statement #${d.number} closed` });
    onClosed(d.number);
  }

  return (
    <section id="draft" aria-labelledby="draft-title" className="scroll-mt-24 rounded-md border border-line bg-surface" data-testid="draft-statement">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="draft-title" className="type-heading text-xl">
              Statement #{d.number}
            </h2>
            <StatusPill status={d.status} testId="draft-status" />
            {d.blockers.length ? (
              <Pill kind="incomplete" data-testid="draft-not-final">
                Not final
              </Pill>
            ) : null}
          </div>
          <p className="mt-1 text-base text-ink-2">
            {empty
              ? "Open. Nothing has happened since the last close."
              : `${d.periodStart ? `Open since ${formatDate(d.periodStart)}` : "Open"}. Nothing here is final until you close it.`}
          </p>
        </div>
        {d.suggestedEnds.length && d.periodStart ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm type-label">From</span>
              <span className="flex h-10 items-center rounded-sm border border-line bg-sunken px-3 tnum text-ink-2">{formatDate(d.periodStart)}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="draft-end" className="text-sm type-label">
                Through
              </label>
              <Select
                id="draft-end"
                value={end ?? ""}
                onChange={(e) => onPeriodEnd(e.target.value === latest ? null : e.target.value)}
                data-testid="draft-period-end"
                className="min-w-[14rem]"
              >
                {ends.map((x) => (
                  <option key={x} value={x}>
                    {weekdayOf(x)}, {formatDate(x)}
                    {x === latest ? " (latest sale)" : weekdayOf(x) === "Sun" ? " (end of week)" : ""}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ) : null}
      </div>

      {empty ? (
        <div className="flex flex-col items-start gap-4 px-4 py-6 sm:px-6" data-testid="nothing-to-close">
          <p className="max-w-[60ch] text-lg text-ink">
            {last
              ? `Nothing to close yet. Statement #${d.number} starts ${formatDate(d.periodStart)}; import next week's report to add its sales.`
              : `No sales for ${st.consignor.name} yet. Tag listings with [${st.consignor.tag || "TAG"}] or assign items in Sales.`}
          </p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/app/import" variant="primary">
              Import next report
            </ButtonLink>
            {!last ? <ButtonLink href="/app/sales">Assign items</ButtonLink> : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 py-5 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_minmax(20rem,26rem)]">
            <div className="flex flex-col gap-2 text-base text-ink-2">
              <p>
                <span className="type-label text-ink">{formatRange(d.periodStart, d.periodEnd)}</span>: {plural(d.entries.length, "entry", "entries")}
                {d.payouts.length ? ` and ${plural(d.payouts.length, "payment")}` : ""}.
              </p>
              {d.laterEntries ? (
                <p>
                  {plural(d.laterEntries, "later entry", "later entries")} after {formatDate(end)} stay for statement #{d.number + 1}.
                </p>
              ) : null}
              <p className="text-sm text-ink-3">
                Refunds use the split of the sale they belong to. A refund for a closed week lands here, never on the closed statement.
              </p>
            </div>
            <dl className="text-base" data-testid="draft-summary">
              <SumRow label={last ? `Opening balance (statement #${last.number})` : "Opening balance"} cents={d.openingBalance} />
              <SumRow label={`This period (${plural(d.entries.length, "entry", "entries")})`} cents={d.periodAmount} />
              {d.payouts.map((p) => (
                <SumRow key={p.id} label={`Payment ${formatDate(p.date, { year: false })}${p.note ? `, ${p.note}` : ""}`} cents={p.amount} deduction />
              ))}
              <SumRow label={d.closingBalance < 0 ? "Closing balance (deduct from next payout)" : "Closing balance"} cents={d.closingBalance} total testId="draft-closing" />
            </dl>
          </div>

          {d.blockers.length ? <Blockers hard={hard} soft={soft} ack={ack} onAck={onAck} /> : null}

          <EntriesTable
            entries={d.entries}
            numberOf={numberOf}
            onOpenStatement={onOpenStatement}
            caption={`Entries on draft statement #${d.number}, by Whatnot Order ID`}
          />
        </div>
      )}

      {!empty ? (
        <div className="no-print sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 mx-2 mb-2 flex flex-col gap-3 rounded-md border border-ink bg-surface px-4 py-3 shadow-float sm:flex-row sm:items-center sm:justify-between lg:bottom-4">
          <div className="min-w-0 text-base" id="close-reasons" aria-live="polite">
            {blocked ? (
              <ul className="flex flex-col gap-0.5 text-warning" data-testid="close-reasons">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : (
              <p className="hidden text-ink-2 sm:block">
                Closing balance <span className="type-figure text-ink">{displayMoney(d.closingBalance)}</span>. Closed statements don&rsquo;t change.
              </p>
            )}
          </div>
          <Button
            variant="primary"
            data-testid="close-statement"
            aria-disabled={blocked || undefined}
            aria-describedby="close-reasons"
            onClick={() => {
              if (blocked) return;
              setCloseError(null);
              setConfirming(true);
            }}
            className="h-auto min-h-10 w-full shrink-0 !whitespace-normal py-2 text-center sm:w-auto"
          >
            {endLabel ? `Close statement #${d.number} through ${endLabel}` : `Close statement #${d.number}`}
          </Button>
        </div>
      ) : null}

      <Dialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={`Close statement #${d.number} through ${endLabel}?`}
        description="Closed statements never change; later changes appear as corrections on the next statement."
        actions={
          <>
            <Button onClick={() => setConfirming(false)}>Keep editing</Button>
            <Button variant="primary" onClick={close} data-testid="close-confirm">
              Close statement #{d.number}
            </Button>
          </>
        }
      >
        <dl className="rounded-sm border border-line px-4 py-2 text-base">
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-ink-2">Period</dt>
            <dd className="tnum">{formatRange(d.periodStart, d.periodEnd)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="text-ink-2">Entries</dt>
            <dd className="tnum">{d.entries.length}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1">
            <dt className="type-label">Closing balance</dt>
            <dd className="type-figure">{displayMoney(d.closingBalance)}</dd>
          </div>
        </dl>
        {softItems && ack ? <p className="text-sm text-ink-2">Your acknowledgement is recorded on the closed statement: &ldquo;{ackLabel(soft)}&rdquo;</p> : null}
        {closeError ? (
          <p role="alert" className="text-base text-negative" data-testid="close-error">
            {closeError}
          </p>
        ) : null}
      </Dialog>
    </section>
  );
}
