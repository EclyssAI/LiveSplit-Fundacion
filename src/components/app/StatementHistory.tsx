"use client";
import { useState, type FormEvent } from "react";
import {
  BASE_LABELS,
  bpsToPercentString,
  centsToDecimalString,
  closedView,
  parseMoney,
  statementViewToCsv,
  statementViewToPdf,
  type ClosedStatementView,
  type ConsignorStatements,
} from "@/core";
import { AffixInput, Button, cn, displayMoney, Field, Input, MoneyValue, useToast } from "@/components/ui";
import { track } from "@/lib/analytics";
import { actions, SHOP_NAME_KEY } from "@/lib/workspace-store";
import { downloadBlob, slug } from "./download";
import { formatDate, formatEffective, formatRange, plural, todayIso } from "./format";
import { carriedTo, EntriesTable, statementText, StatusPill, SumRow } from "./statement-ui";

/** Shop name from Settings; "" when unset (the PDF then omits "from …"). */
export function readShopName(): string {
  try {
    return localStorage.getItem(SHOP_NAME_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

/** File base name of a closed statement: "statement-2-marcus-r-sample". */
export function statementFileBase(st: ConsignorStatements, number: number): string {
  return `statement-${number}-${slug(st.consignor.name)}`;
}

/** Download closed statement #number as CSV (engine view → core writer; no maths here). */
export function downloadStatementCsv(st: ConsignorStatements, number: number): void {
  downloadBlob(statementViewToCsv(closedView(st, number)), `${statementFileBase(st, number)}.csv`, "text/csv;charset=utf-8");
}

/** Download closed statement #number as PDF. Throws if the PDF can't be built. */
export async function downloadStatementPdf(st: ConsignorStatements, number: number): Promise<void> {
  const bytes = await statementViewToPdf(closedView(st, number), { sellerName: readShopName(), generatedAt: formatDate(todayIso()) });
  downloadBlob(new Uint8Array(bytes), `${statementFileBase(st, number)}.pdf`, "application/pdf");
}

function RecordPayment({ st, c }: { st: ConsignorStatements; c: ClosedStatementView }) {
  const toast = useToast();
  const [amount, setAmount] = useState(() => (c.remaining > 0 ? centsToDecimalString(c.remaining) : ""));
  const [date, setDate] = useState(todayIso);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const first = st.consignor.name.replace(/\s*\(sample\)$/, "");

  function submit(e: FormEvent) {
    e.preventDefault();
    const cents = parseMoney(amount);
    if (cents === undefined || cents === null || cents <= 0) {
      setError("Enter an amount more than $0, like 120.00");
      return;
    }
    setError(null);
    const r = actions.recordPayout({ consignorId: st.consignor.id, amount: cents, date, note, settlementId: c.id });
    if (!r.ok) {
      setFormError(r.error);
      return;
    }
    setFormError(null);
    track("payment_recorded", { statement: c.number, partial: cents < c.remaining });
    toast({ message: `Payment recorded on statement #${c.number}` });
  }

  return (
    <form onSubmit={submit} aria-label={`Record a payment for statement #${c.number}`} className="flex flex-col gap-3">
      <p className="text-base text-ink-2">
        Record what you paid {first.replace(/\.$/, "")}. We don&rsquo;t move money; we keep the record and update the balance.
      </p>
      <div className="grid gap-4 sm:grid-cols-[10rem_11rem_1fr_auto] sm:items-start">
        <Field label="Amount" error={error} help={c.remaining > 0 ? `${displayMoney(c.remaining)} still to pay` : undefined}>
          {(ids) => <AffixInput {...ids} prefix="$" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" data-testid="statement-pay-amount" />}
        </Field>
        <Field label="Date">
          {(ids) => <Input {...ids} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />}
        </Field>
        <Field label="Note" help="How you paid, e.g. Zelle or cash.">
          {(ids) => <Input {...ids} value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />}
        </Field>
        <div className="flex sm:pt-[26px]">
          <Button type="submit" variant="primary" data-testid="statement-pay-submit" className="w-full sm:w-auto">
            Record payment
          </Button>
        </div>
      </div>
      {formError ? (
        <p role="alert" className="text-sm text-negative">
          {formError}
        </p>
      ) : null}
    </form>
  );
}

function StatementDetail({ st, number, numberOf, onOpen }: { st: ConsignorStatements; number: number; numberOf: (id: string) => number | null; onOpen: (n: number) => void }) {
  const toast = useToast();
  const [pdfBusy, setPdfBusy] = useState(false);
  const c = st.closed.find((s) => s.number === number);
  if (!c) return null;
  const v = closedView(st, number);
  const text = statementText(v, { paid: c.paid, remaining: c.remaining });

  function exportCsv() {
    downloadStatementCsv(st, number);
    track("export_csv", { kind: "closed_statement" });
    toast({ message: `Statement #${number} downloaded as CSV` });
  }

  async function exportPdf() {
    setPdfBusy(true);
    try {
      await downloadStatementPdf(st, number);
      track("export_pdf", { kind: "closed_statement" });
      toast({ message: `Statement #${number} downloaded as PDF` });
    } catch (e) {
      toast({ message: `Download failed: ${e instanceof Error ? e.message : "unknown error"}. Your data is unchanged.`, tone: "error" });
    } finally {
      setPdfBusy(false);
    }
  }

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      toast({ message: "Summary copied" });
    } catch {
      toast({ message: "Couldn't copy here. Open “Show the text” and copy it by hand.", tone: "error" });
    }
  }

  return (
    <article id="statement-detail" aria-labelledby="statement-detail-title" className="scroll-mt-24 rounded-md border border-ink bg-surface" data-testid="statement-detail" data-status={c.status}>
      <header className="grid border-b border-ink md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-1 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id="statement-detail-title" className="type-heading text-xl">
              Statement #{c.number}
            </h3>
            <StatusPill status={c.status} testId="detail-status" />
          </div>
          <p className="text-base text-ink-2">
            {formatRange(c.periodStart, c.periodEnd)}. Closed {formatDate(c.closedAt.slice(0, 10))}; never recalculated.
          </p>
        </div>
        <div className={cn("flex min-w-[14rem] flex-col justify-center gap-0.5 border-t border-ink px-4 py-4 sm:px-6 md:border-l md:border-t-0", c.remaining > 0 ? "bg-consignor-soft" : "bg-sunken")}>
          <p className="text-sm type-label text-ink-2">
            {c.remaining > 0 ? "Still to pay" : carriedTo(c) !== null ? `Balance carried to #${carriedTo(c)}` : c.closingBalance < 0 ? "Overpaid" : "Paid in full"}
          </p>
          <MoneyValue cents={c.remaining > 0 ? c.remaining : carriedTo(c) !== null || c.closingBalance < 0 ? c.closingBalance : c.paid} tone="consignor" size="xl" data-testid="detail-remaining" />
        </div>
      </header>

      <div className="flex flex-col gap-6 px-4 py-5 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_minmax(20rem,26rem)]">
          <div className="flex flex-col gap-3 text-base">
            <h4 className="type-heading text-lg">Rules on this statement</h4>
            {c.ruleVersions.length ? (
              <ul className="flex flex-col gap-1 text-ink-2">
                {c.ruleVersions.map((r) => (
                  <li key={r.id}>
                    <span className="text-ink">
                      {bpsToPercentString(r.consignorBps)} of {BASE_LABELS[r.base].toLowerCase()}
                    </span>
                    , effective {formatEffective(r.effectiveFrom, true)}
                    {r.note ? `. ${r.note}` : ""}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-2">No sale entries, so no split rule was used.</p>
            )}
            {c.acknowledgements.length ? (
              <ul className="flex flex-col gap-1 text-sm text-ink-2">
                {c.acknowledgements.map((a) => (
                  <li key={a}>Acknowledged at close: {a}</li>
                ))}
              </ul>
            ) : null}
            {c.pendingCorrection !== 0 ? (
              <p className="rounded-sm border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning">
                Data for this period changed after it closed. A correction of {displayMoney(c.pendingCorrection)} goes on statement #{st.draft.number}; this
                statement stays as it is.
              </p>
            ) : null}
          </div>
          <dl className="text-base" data-testid="detail-summary">
            <SumRow label="Opening balance" cents={c.openingBalance} />
            <SumRow label={`This period (${plural(c.entries.length, "entry", "entries")})`} cents={c.periodAmount} />
            {c.payouts.map((p) => (
              <SumRow key={p.id} label={`Payment ${formatDate(p.date, { year: false })}`} cents={p.amount} deduction />
            ))}
            <SumRow label="Closing balance" cents={c.closingBalance} total testId="detail-closing" />
            <SumRow label="Paid against this statement" cents={c.paid} deduction testId="detail-paid" />
          </dl>
        </div>

        <EntriesTable entries={c.entries} numberOf={numberOf} onOpenStatement={onOpen} caption={`Entries on closed statement #${c.number}`} />

        <section id="statement-share" aria-labelledby="share-title" className="no-print scroll-mt-24 flex flex-col gap-3 border-t border-line pt-5">
          <h4 id="share-title" className="type-heading text-lg">
            Share
          </h4>
          <p className="text-base text-ink-2">
            Share {st.consignor.name.replace(/\s*\(sample\)$/, "")}&rsquo;s statement: opening balance, this week&rsquo;s lines, closing balance. Download it and send it
            the way you usually do.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void exportPdf()} loading={pdfBusy} loadingLabel="Downloading…" data-testid="share-pdf">
              Download PDF
            </Button>
            <Button onClick={exportCsv} data-testid="share-csv">
              Download CSV
            </Button>
            <Button variant="quiet" onClick={() => void copyText()} data-testid="share-copy">
              Copy text summary
            </Button>
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer type-label text-ink">Show the text</summary>
            <textarea readOnly value={text} rows={Math.min(14, text.split("\n").length + 1)} aria-label="Statement summary text" className="mt-2 w-full rounded-sm border border-line bg-sunken p-3 font-sans text-table tnum text-ink" data-testid="share-text" />
          </details>
        </section>

        <section id="statement-pay" aria-labelledby="pay-title" className="no-print scroll-mt-24 flex flex-col gap-3 border-t border-line pt-5">
          <h4 id="pay-title" className="type-heading text-lg">
            Record payment
          </h4>
          {carriedTo(c) !== null ? (
            <p className="text-base text-ink-2" data-testid="carried-note">
              Balance carried to #{carriedTo(c)}. Its unpaid part is included in statement #{carriedTo(c)}&rsquo;s closing balance; record payments there so nothing is counted twice.
            </p>
          ) : c.status === "PAID" ? (
            <p className="text-base text-ink-2" data-testid="paid-note">
              {c.closingBalance <= 0 ? "Nothing was due on this statement." : `Paid in full: ${displayMoney(c.paid)} recorded against it.`}
            </p>
          ) : (
            <RecordPayment key={`${c.id}-${c.remaining}`} st={st} c={c} />
          )}
        </section>
      </div>
    </article>
  );
}

export function StatementHistory({
  st,
  open,
  onOpen,
  numberOf,
}: {
  st: ConsignorStatements;
  open: number | null;
  onOpen: (n: number | null) => void;
  numberOf: (id: string) => number | null;
}) {
  const rows = [...st.closed].reverse();
  return (
    <section id="history" aria-labelledby="history-title" className="scroll-mt-24 rounded-md border border-line bg-surface" data-testid="statement-history">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
        <h2 id="history-title" className="type-heading text-lg">
          Closed statements
        </h2>
        <p className="text-sm text-ink-3">Snapshots. They never change after closing.</p>
      </div>
      <div className="flex flex-col gap-5 px-4 py-4 sm:px-6 sm:py-5">
        {rows.length === 0 ? (
          <p className="text-base text-ink-2">No statements closed yet. Close statement #{st.draft.number} above when the week is done.</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-table">
                <caption className="sr-only">Closed statements, newest first</caption>
                <thead className="bg-sunken text-left text-sm text-ink-2">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 type-label">#</th>
                    <th scope="col" className="px-3 py-2.5 type-label">Period</th>
                    <th scope="col" className="px-3 py-2.5 type-label">Status</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Closing balance</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Paid</th>
                    <th scope="col" className="px-3 py-2.5 text-right type-label">Remaining</th>
                    <th scope="col" className="px-3 py-2.5">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} data-testid="history-row" data-status={c.status} className={cn("border-t border-line", open === c.number && "shadow-[inset_2px_0_0_var(--color-ink)] bg-sunken/60")}>
                      <td className="px-3 py-2.5 type-figure">{c.number}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 tnum">{formatRange(c.periodStart, c.periodEnd)}</td>
                      <td className="px-3 py-2.5">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <StatusPill status={c.status} testId="history-status" />
                          {carriedTo(c) !== null ? <span className="text-sm text-ink-3">Balance carried to #{carriedTo(c)}</span> : null}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={c.closingBalance} tone="consignor" />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={c.paid} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <MoneyValue cents={c.remaining} tone="consignor" />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <Button size="sm" variant={open === c.number ? "quiet" : "secondary"} onClick={() => onOpen(open === c.number ? null : c.number)} aria-expanded={open === c.number} data-testid="history-open">
                          {open === c.number ? "Hide" : "Open"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="flex flex-col divide-y divide-line md:hidden">
              {rows.map((c) => (
                <li key={c.id} data-testid="history-row" data-status={c.status} className="flex flex-col gap-2 py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="type-label">Statement #{c.number}</p>
                      <p className="text-sm text-ink-3 tnum">{formatRange(c.periodStart, c.periodEnd)}</p>
                    </div>
                    <span className="flex flex-col items-end gap-1">
                      <StatusPill status={c.status} testId="history-status" />
                      {carriedTo(c) !== null ? <span className="text-sm text-ink-3">Balance carried to #{carriedTo(c)}</span> : null}
                    </span>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-right text-sm">
                    <div>
                      <dt className="text-ink-2">Closing</dt>
                      <dd>
                        <MoneyValue cents={c.closingBalance} tone="consignor" className="type-dense" />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-2">Paid</dt>
                      <dd>
                        <MoneyValue cents={c.paid} className="type-dense" />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-2">Remaining</dt>
                      <dd>
                        <MoneyValue cents={c.remaining} tone="consignor" className="type-dense" />
                      </dd>
                    </div>
                  </dl>
                  <Button size="sm" onClick={() => onOpen(open === c.number ? null : c.number)} aria-expanded={open === c.number} data-testid="history-open">
                    {open === c.number ? "Hide statement" : `Open statement #${c.number}`}
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}
        {open !== null ? <StatementDetail st={st} number={open} numberOf={numberOf} onOpen={(n) => onOpen(n)} /> : null}
      </div>
    </section>
  );
}
