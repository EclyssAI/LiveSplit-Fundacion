"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BASE_LABELS, bpsToPercentString, parseMoney, statementToCsv, statementToPdf, type ConsignorResult, type LineResult } from "@/core";
import { AffixInput, Button, ButtonLink, cn, Field, Input, MoneyValue, Pill, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { actions, SHOP_NAME_KEY, useWorkspace } from "@/lib/workspace-store";
import { EmptyState, PageSkeleton, Panel } from "./AppShell";
import { downloadBlob, slug } from "./download";
import { formatDate, formatPeriod, plural, splitLabel, todayIso } from "./format";
import { SplitEditor } from "./SplitEditor";

/** Shop name from Settings; "" when unset (the PDF then omits "from …"). */
function readShopName(): string {
  try {
    return localStorage.getItem(SHOP_NAME_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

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
    toast({ message: "Payout recorded" });
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[10rem_11rem_1fr_auto] sm:items-start" aria-label="Record payout">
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
        <Button type="submit" variant="primary" data-testid="record-payout" className="w-full sm:w-auto">
          Record payout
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
  const { ready, ledger } = useWorkspace();
  const toast = useToast();
  const [pdfBusy, setPdfBusy] = useState(false);
  const viewed = useRef<string | null>(null);
  const cr = ledger.consignors.find((c) => c.consignor.id === id);

  useEffect(() => {
    if (!cr || viewed.current === id) return;
    viewed.current = id;
    track("statement_viewed");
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
  const period = formatPeriod(cr.lines.map((l) => l.line.date));
  const periodLabel = period ?? "All imported sales";
  const rulePct = bpsToPercentString(c.rule.consignorBps);
  const negative = cr.balance < 0;

  function exportCsv() {
    if (!cr) return;
    downloadBlob(statementToCsv(cr), `statement-${slug(cr.consignor.name)}.csv`, "text/csv;charset=utf-8");
    track("export_csv", { kind: "statement" });
    toast({ message: "Statement exported as CSV" });
  }

  async function exportPdf() {
    if (!cr) return;
    setPdfBusy(true);
    try {
      const bytes = await statementToPdf(cr, { sellerName: readShopName(), generatedAt: formatDate(todayIso()), periodLabel });
      downloadBlob(new Uint8Array(bytes), `statement-${slug(cr.consignor.name)}.pdf`, "application/pdf");
      track("export_pdf", { kind: "statement" });
      toast({ message: "Statement exported as PDF" });
    } catch (e) {
      toast({ message: `Export failed: ${e instanceof Error ? e.message : "unknown error"}. Your data is unchanged.`, tone: "error" });
    } finally {
      setPdfBusy(false);
    }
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
          <p className="text-base text-ink-2">Statement for {periodLabel}</p>
          <p className="text-base text-ink">
            Split {splitLabel(c.rule.consignorBps)}: {rulePct} of each sale, worked out on {BASE_LABELS[c.rule.base].toLowerCase()}.
          </p>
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

      <div className="no-print flex flex-wrap gap-3">
        <Button variant="primary" onClick={() => void exportPdf()} loading={pdfBusy} loadingLabel="Exporting…" data-testid="export-pdf">
          Export PDF
        </Button>
        <Button onClick={exportCsv} data-testid="export-csv">
          Export CSV
        </Button>
        <Button variant="quiet" onClick={() => window.print()}>
          Print
        </Button>
        <a href="#split" className="inline-flex h-10 items-center px-1 type-label text-ink underline-offset-4 hover:underline">
          Edit split
        </a>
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

      <Panel title="Statement lines" id="lines">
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

      <Panel title="Payouts" id="payouts">
        {cr.payouts.length === 0 ? (
          <p className="mb-5 text-base text-ink-2">No payouts recorded yet.</p>
        ) : (
          <ul className="mb-5 flex flex-col divide-y divide-line">
            {cr.payouts.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0">
                <div>
                  <p className="text-base">{formatDate(p.date)}</p>
                  <p className="text-sm text-ink-3">{p.note || "Payout recorded"}</p>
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
                              message: "Payout removed",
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
          <h3 className="mb-3 type-heading text-lg">Record payout</h3>
          <RecordPayout cr={cr} />
        </div>
      </Panel>

      <Panel title="Split rule" id="split" className="no-print">
        <SplitEditor consignor={c} balance={cr.balance} />
      </Panel>

      <p className="text-sm text-ink-3">
        {plural(cr.lines.length, "line")}, every one traceable to a Whatnot Order ID. Independent tool. Not affiliated with Whatnot, Inc. Not tax advice.
      </p>
    </article>
  );
}
