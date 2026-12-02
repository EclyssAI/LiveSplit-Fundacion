"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { addDays, BASE_LABELS, bpsToPercentString, parseMoney, statementToCsv, type ConsignorResult, type LineResult } from "@/core";
import { AffixInput, Button, ButtonLink, cn, Field, Input, Logo, MoneyValue, Pill, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { BRAND_NAME } from "@/lib/brand";
import { actions, statementsOf, useWorkspace } from "@/lib/workspace-store";
import { EmptyState, PageSkeleton, Panel } from "./AppShell";
import { DraftStatement } from "./DraftStatement";
import { downloadBlob, slug } from "./download";
import { formatDate, formatPeriod, plural, splitLabel, todayIso } from "./format";
import { LoopStepper, loopSteps, type StepKey } from "./LoopStepper";
import { RuleHistory } from "./RuleHistory";
import { downloadStatementCsv, downloadStatementPdf, StatementHistory } from "./StatementHistory";

function LineStatus({ r }: { r: LineResult }) {
  return (
    <>
      {r.excluded ? <Pill kind="neutral">Cancelled</Pill> : null}
      {r.refund > 0 && r.refundFromAdjustments === 0 ? <Pill kind="refund">Refunded</Pill> : null}
    </>
  );
}

function LateRefund({ r }: { r: LineResult }) {
  if (r.clawback <= 0) return null;
  return (
    <span className="mt-1 inline-flex items-center gap-2" data-testid="late-refund">
      <Pill kind="refund">Late refund</Pill>
      <MoneyValue cents={r.clawback} deduction tone="negative" />
    </span>
  );
}

function RecordPayout({ cr }: { cr: ConsignorResult }) {
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    const cents = parseMoney(amount);
    if (cents === undefined || cents === null || cents <= 0) {
      setError("Enter an amount more than $0, like 120.00");
      return;
    }
    setError(null);
    const r = actions.recordPayout({ consignorId: cr.consignor.id, amount: cents, date, note });
    if (!r.ok) {
      setFormError(r.error);
      return;
    }
    setFormError(null);
    setAmount("");
    setNote("");
    toast({ message: "Payment recorded. It counts on the next statement." });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[10rem_11rem_1fr_auto] sm:items-start" aria-label="Record a payment not tied to a statement">
      <Field label="Amount" error={error}>
        {(ids) => <AffixInput {...ids} prefix="$" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" data-testid="payout-amount" />}
      </Field>
      <Field label="Date">
        {(ids) => <Input {...ids} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />}
      </Field>
      <Field label="Note" help="How you paid, e.g. Zelle or cash.">
        {(ids) => <Input {...ids} value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />}
      </Field>
      <div className="flex sm:pt-[26px]">
        <Button type="submit" data-testid="record-payout" className="w-full sm:w-auto">
          Record other payment
        </Button>
      </div>
      {formError ? (
        <p role="alert" className="text-sm text-negative sm:col-span-4">
          {formError}
        </p>
      ) : null}
    </form>
  );
}

export function StatementScreen() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { ready, ledger, workspace } = useWorkspace();
  const toast = useToast();
  const [pdfBusy, setPdfBusy] = useState(false);
  const [periodEnd, setPeriodEnd] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const viewed = useRef<string | null>(null);
  const cr = ledger.consignors.find((c) => c.consignor.id === id);

  useEffect(() => {
    if (!cr || viewed.current === id) return;
    viewed.current = id;
    track("statement_viewed");
    // Deep links (#split from the consignor list, #history from the overview) once the page has rendered.
    const hash = window.location.hash.slice(1);
    if (hash) requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }));
  }, [cr, id]);

  if (!ready) return <PageSkeleton />;
  if (!cr) {
    return (
      <EmptyState message="This consignor isn't in your workspace. They may have been removed.">
        <ButtonLink href="/app/consignors" variant="primary">
          All consignors
        </ButtonLink>
      </EmptyState>
    );
  }

  const c = cr.consignor;
  // Statements from the engine; a period end that no longer exists (e.g. after a close) falls back to the latest.
  const st0 = statementsOf(workspace, ledger, c.id, periodEnd);
  const st = periodEnd && !st0.draft.suggestedEnds.includes(periodEnd) ? statementsOf(workspace, ledger, c.id, null) : st0;
  const lastClosed = st.closed[st.closed.length - 1] ?? null;
  const closedThrough = lastClosed?.periodEnd ?? null;
  const ruleDefaultFrom = closedThrough ? addDays(closedThrough, 1) : (st.draft.periodStart ?? todayIso());
  const numbers = new Map(st.closed.map((s) => [s.id, s.number]));
  const numberOf = (sid: string) => numbers.get(sid) ?? null;
  const { steps, pay } = loopSteps(st, ack);

  const period = formatPeriod(cr.lines.map((l) => l.line.date));
  const periodLabel = period ?? "no dated sales yet";
  const rulePct = bpsToPercentString(c.rule.consignorBps);
  const negative = cr.balance < 0;

  function scrollTo(elId: string) {
    // after React commits the state change
    requestAnimationFrame(() => document.getElementById(elId)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function openStatement(n: number | null, target = "statement-detail") {
    setOpen(n);
    if (n !== null) scrollTo(target);
  }

  function go(k: StepKey) {
    if (k === "review") scrollTo(st.draft.blockers.length ? "draft-blockers" : "draft");
    else if (k === "close") scrollTo("draft");
    else if (lastClosed) openStatement(lastClosed.number, k === "share" ? "statement-share" : "statement-pay");
    else scrollTo("history");
  }

  /** Header export = the latest CLOSED statement (the file a consignor gets), never the all-weeks ledger. */
  function exportCsv() {
    if (!lastClosed) return;
    downloadStatementCsv(st, lastClosed.number);
    track("export_csv", { kind: "closed_statement" });
    toast({ message: `Statement #${lastClosed.number} downloaded as CSV` });
  }

  async function exportPdf() {
    if (!lastClosed) return;
    setPdfBusy(true);
    try {
      await downloadStatementPdf(st, lastClosed.number);
      track("export_pdf", { kind: "closed_statement" });
      toast({ message: `Statement #${lastClosed.number} downloaded as PDF` });
    } catch (e) {
      toast({ message: `Download failed: ${e instanceof Error ? e.message : "unknown error"}. Your data is unchanged.`, tone: "error" });
    } finally {
      setPdfBusy(false);
    }
  }

  function exportLedger() {
    if (!cr) return;
    downloadBlob(statementToCsv(cr), `ledger-${slug(cr.consignor.name)}.csv`, "text/csv;charset=utf-8");
    track("export_csv", { kind: "ledger" });
    toast({ message: "Ledger downloaded as CSV (not a statement)" });
  }

  return (
    <article className="flex flex-col gap-6">
      <Link href="/app/consignors" className="no-print w-fit text-sm type-label text-ink-2 underline-offset-4 hover:text-ink hover:underline">
        All consignors
      </Link>

      {/* Label strip */}
      <header className="print-avoid-break grid overflow-hidden rounded-md border border-ink bg-surface md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-1.5 px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-heading text-2xl">{c.name}</h1>
            {c.tag ? <Pill kind="consignor">[{c.tag}]</Pill> : null}
          </div>
          <p className="text-base text-ink-2">
            {st.closed.length
              ? `${plural(st.closed.length, "closed statement")}, latest through ${formatDate(closedThrough)}. Sales from ${periodLabel}.`
              : `Sales from ${periodLabel}. No statement closed yet.`}
          </p>
          <p className="text-base text-ink">
            Split {splitLabel(c.rule.consignorBps)}: {rulePct} of each sale, worked out on {BASE_LABELS[c.rule.base].toLowerCase()}.
          </p>
          <div className="no-print mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void exportPdf()} loading={pdfBusy} loadingLabel="Downloading…" aria-disabled={!lastClosed || undefined} aria-describedby="export-latest-help" data-testid="export-pdf">
              {lastClosed ? `Statement #${lastClosed.number} PDF` : "Statement PDF"}
            </Button>
            <Button size="sm" onClick={exportCsv} aria-disabled={!lastClosed || undefined} aria-describedby="export-latest-help" data-testid="export-csv">
              {lastClosed ? `Statement #${lastClosed.number} CSV` : "Statement CSV"}
            </Button>
            <span id="export-latest-help" className="text-sm text-ink-3">
              {lastClosed ? "Latest closed statement, the file to send." : `Nothing to download yet: close statement #${st.draft.number} first.`}
            </span>
          </div>
        </div>
        <div
          className={cn(
            "flex min-w-[15rem] flex-col justify-center gap-1 border-t border-ink px-5 py-5 sm:px-6 md:border-l md:border-t-0",
            negative ? "bg-negative-soft" : "bg-consignor-soft",
          )}
        >
          <p className={cn("text-sm type-label", negative ? "text-negative" : "text-consignor")}>{negative ? "Owes you back" : "Balance owed"}</p>
          <MoneyValue cents={cr.balance} tone="consignor" animate data-testid="statement-balance" className="type-display text-3xl tnum sm:text-[2.5rem] sm:leading-[2.75rem]" />
          {negative ? <Pill kind="clawback" className="w-fit">Clawback: deduct from next payout</Pill> : null}
          {cr.linesMissingCost > 0 ? (
            <Pill kind="incomplete" className="w-fit" data-testid="statement-not-final">
              Not final: {cr.linesMissingCost} items need a cost
            </Pill>
          ) : null}
        </div>
      </header>

      <LoopStepper steps={steps} pay={pay} onGo={go} />

      <DraftStatement
        st={st}
        ack={ack}
        onAck={setAck}
        onPeriodEnd={setPeriodEnd}
        numberOf={numberOf}
        onOpenStatement={openStatement}
        onClosed={(n) => {
          setPeriodEnd(null);
          setAck(false);
          openStatement(n);
        }}
      />

      <StatementHistory st={st} open={open} onOpen={openStatement} numberOf={numberOf} />

      <Panel title="Split rule" id="split" className="no-print scroll-mt-24">
        <RuleHistory key={`${c.id}-${closedThrough ?? "open"}`} consignor={c} defaultFrom={ruleDefaultFrom} closedThrough={closedThrough} />
      </Panel>

      <details id="ledger" className="group no-print scroll-mt-24 rounded-md border border-line bg-surface" data-testid="ledger">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-4 sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="flex flex-wrap items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-ink-2 transition-transform duration-[var(--motion-fast)] group-open:rotate-90">
              <path d="M6 3.5L10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="type-heading text-lg">Ledger (all weeks)</span>
            <Pill kind="neutral" data-testid="ledger-not-statement">
              Not a statement
            </Pill>
          </span>
          <span className="text-sm text-ink-3">For checking. Send {c.name.replace(/\s*\(sample\)$/, "")} the closed statements above.</span>
        </summary>
        <div className="flex flex-col gap-6 border-t border-line px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[70ch] text-base text-ink-2">
            Every sale and payment since the first import, across all weeks. The balance owed at the top comes from here. It&rsquo;s a working view, not a
            statement: statements are the closed weeks.
          </p>
          <Button size="sm" variant="quiet" onClick={exportLedger} data-testid="ledger-csv">
            Download ledger CSV
          </Button>
        </div>

      <section aria-labelledby="summary-title" className="print-avoid-break grid gap-6 rounded-md border border-line bg-surface px-5 py-5 sm:px-6 lg:grid-cols-[1fr_minmax(22rem,28rem)]">
        <div>
          <h2 id="summary-title" className="type-heading text-lg">
            How the balance adds up
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 text-base sm:grid-cols-3 lg:grid-cols-1">
            <div>
              <dt className="text-sm text-ink-2">Items sold</dt>
              <dd className="type-figure">{cr.itemsSold}</dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Sales after refunds</dt>
              <dd>
                <MoneyValue cents={cr.gross} />
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-2">Split base ({BASE_LABELS[c.rule.base].toLowerCase()})</dt>
              <dd>
                <MoneyValue cents={cr.splitBase} animate />
              </dd>
            </div>
          </dl>
        </div>
        <table className="w-full self-start text-base" data-testid="statement-summary">
          <caption className="sr-only">Owed minus paid equals balance</caption>
          <tbody>
            {cr.clawbacks > 0 ? (
              <>
                <tr>
                  <th scope="row" className="py-1.5 pr-4 text-left type-ui text-ink-2">
                    {rulePct} share before late refunds
                  </th>
                  <td className="py-1.5 text-right">
                    {/* engine fields only: owed + clawbacks = share before the later report's refunds */}
                    <MoneyValue cents={cr.owed + cr.clawbacks} tone="consignor" animate />
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="py-1.5 pr-4 text-left type-ui text-ink-2">
                    Late refunds
                  </th>
                  <td className="py-1.5 text-right">
                    <MoneyValue cents={cr.clawbacks} deduction data-testid="statement-clawbacks" />
                  </td>
                </tr>
              </>
            ) : null}
            <tr className={cr.clawbacks > 0 ? "border-t border-line" : undefined}>
              <th scope="row" className="py-1.5 pr-4 text-left type-label">
                Owed ({rulePct} of each item, rounded per item)
              </th>
              <td className="py-1.5 text-right">
                <MoneyValue cents={cr.owed} tone="consignor" animate className="type-figure" />
              </td>
            </tr>
            <tr>
              <th scope="row" className="py-1.5 pr-4 text-left type-ui text-ink-2">
                Paid
              </th>
              <td className="py-1.5 text-right">
                <MoneyValue cents={cr.paid} deduction tone="ink" />
              </td>
            </tr>
            <tr className="border-t-2 border-ink">
              <th scope="row" className="pt-2.5 pr-4 text-left type-label">
                {negative ? "Balance (deduct from next payout)" : "Balance owed"}
              </th>
              <td className="pt-2.5 text-right">
                <MoneyValue cents={cr.balance} tone="consignor" size="lg" animate className="type-figure-lg" />
              </td>
            </tr>
          </tbody>
        </table>
        {cr.clawbacks === 0 ? <span className="sr-only" data-testid="statement-clawbacks">$0.00</span> : null}
        {cr.clawbacks > 0 ? (
          <p className="text-sm text-ink-2 lg:col-span-2">
            Late refunds come from a later report on sales already on this statement. If you paid before the refund arrived, the difference comes
            off the next payout.
          </p>
        ) : null}
      </section>

      <Panel title="All sales" id="lines">
        {cr.lines.length === 0 ? (
          <p className="text-base text-ink-2">No items tagged [{c.tag}] in this period.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-table">
                <caption className="sr-only">Every sale on this statement, by Whatnot Order ID</caption>
                <thead className="bg-sunken text-left text-sm text-ink-2">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 type-label">Date</th>
                    <th scope="col" className="px-3 py-2.5 type-label">Order ID</th>
                    <th scope="col" className="px-3 py-2.5 type-label">Item</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Sale</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Refund</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Fees</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Split base</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {cr.lines.map((r) => (
                    <tr
                      key={r.line.id}
                      className={cn("print-avoid-break border-t border-line align-top", r.excluded && "text-ink-3", r.clawback > 0 && "shadow-[inset_3px_0_0_var(--color-negative)]")}
                      data-testid={r.clawback > 0 ? "statement-late-refund" : undefined}
                    >
                      <td className="whitespace-nowrap px-3 py-2.5 tnum">{formatDate(r.line.date, { year: false })}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 order-id">{r.line.orderId}</td>
                      <td className="max-w-[22rem] px-3 py-2.5">
                        <span className="line-clamp-2">{r.line.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
                          {r.line.show ?? "Unassigned show"}
                          <LineStatus r={r} />
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={r.gross} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={r.refund} deduction />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={r.fees.total} deduction tone="ink-2" estimated={r.feeSource === "estimated"} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={r.splitBase ?? 0} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <span className="flex flex-col items-end">
                          <MoneyValue cents={r.consignorShare} tone="consignor" animate />
                          <LateRefund r={r} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="flex flex-col divide-y divide-line md:hidden">
              {cr.lines.map((r) => (
                <li key={r.line.id} className={cn("py-3 first:pt-0", r.clawback > 0 && "border-l-[3px] border-l-negative pl-3")}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="line-clamp-2 text-base">{r.line.title}</span>
                    <MoneyValue cents={r.consignorShare} tone="consignor" className="type-dense text-base" animate />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
                    <span>{formatDate(r.line.date, { year: false })}</span>
                    <span className="order-id">{r.line.orderId}</span>
                    <LineStatus r={r} />
                  </div>
                  <LateRefund r={r} />
                  <details className="mt-1">
                    <summary className="touch-target flex h-8 cursor-pointer items-center text-sm type-label text-ink">Details</summary>
                    <dl className="mt-1 grid grid-cols-2 gap-y-1 text-table">
                      <dt className="text-ink-2">Sale</dt>
                      <dd className="text-right">
                        <MoneyValue cents={r.gross} />
                      </dd>
                      <dt className="text-ink-2">Refund</dt>
                      <dd className="text-right">
                        <MoneyValue cents={r.refund} deduction />
                      </dd>
                      <dt className="text-ink-2">Fees</dt>
                      <dd className="text-right">
                        <MoneyValue cents={r.fees.total} deduction tone="ink-2" estimated={r.feeSource === "estimated"} />
                      </dd>
                      <dt className="text-ink-2">Split base</dt>
                      <dd className="text-right">
                        <MoneyValue cents={r.splitBase ?? 0} />
                      </dd>
                    </dl>
                  </details>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      <Panel title="All payments" id="payouts">
        {cr.payouts.length === 0 ? (
          <p className="mb-5 text-base text-ink-2">No payments recorded yet.</p>
        ) : (
          <ul className="mb-5 flex flex-col divide-y divide-line">
            {cr.payouts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0">
                <div>
                  <p className="text-base">{formatDate(p.date)}</p>
                  <p className="text-sm text-ink-3">{p.note || "Payment recorded"}</p>
                </div>
                <div className="flex items-center gap-3">
                  <MoneyValue cents={p.amount} deduction tone="ink" />
                  <Button
                    size="sm"
                    variant="quiet"
                    className="no-print"
                    onClick={() => {
                      const r = actions.removePayout(p.id);
                      toast(
                        r.ok
                          ? {
                              message: "Payment removed",
                              action: {
                                label: "Undo",
                                onClick: () => actions.recordPayout({ consignorId: p.consignorId, amount: p.amount, date: p.date, note: p.note }),
                              },
                            }
                          : { message: r.error, tone: "error" },
                      );
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="no-print border-t border-line pt-5">
          <h3 className="type-heading text-lg">Payment not tied to a statement</h3>
          <p className="mb-3 mt-1 text-sm text-ink-3">
            Only for advances or anything paid outside a statement; it counts on the next statement. To pay a statement, use Record payment on the closed statement above.
          </p>
          <RecordPayout cr={cr} />
        </div>
      </Panel>
        </div>
      </details>

      <p className="flex items-start gap-2 text-sm text-ink-3">
        <Logo variant="mark" decorative className="mt-px h-4 shrink-0" />
        <span>
          {plural(cr.lines.length, "line")}, every one traceable to a Whatnot Order ID. Prepared with {BRAND_NAME}, an independent tool. Not affiliated with Whatnot, Inc. Not tax advice.
        </span>
      </p>
    </article>
  );
}
