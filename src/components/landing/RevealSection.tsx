"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BASE_LABELS, bpsToPercentString, type SettlementEntry, type StatementView } from "@/core";
import { cn } from "@/components/ui/cn";
import { MoneyValue } from "@/components/ui/MoneyValue";
import { Pill } from "@/components/ui/Pill";
import { track } from "@/lib/analytics";
import { useLandingSample } from "./sample-data";
import { formatDay, formatPeriod } from "./format";
import { DEMO_STATEMENT_HREF } from "./TrackedLinks";
import { H2, LEAD, SECTION, WRAP } from "./styles";

type NoteKey = "strip" | "opening" | "order" | "refund" | "payment" | "closing";

const NOTES: { key: NoteKey; text: string }[] = [
  { key: "strip", text: "Who, which week, which split rule." },
  { key: "opening", text: "Opens where statement #1 closed." },
  { key: "order", text: "Every line is a Whatnot Order ID." },
  { key: "refund", text: "A refund for a week already closed lands here. Statement #1 doesn't change." },
  { key: "payment", text: "The payment you recorded for #1." },
  { key: "closing", text: "What's still owed. Share it as PDF, CSV or text." },
];

/**
 * Landing teaser (audit V2 M5): Marcus's weekly statement #2 from the sample data, closed by the real engine
 * on a local copy (sample-data.ts). Opening balance from #1 → entries including the late refund → the payment
 * recorded against #1 → closing balance. Every amount is an engine value; nothing is summed here.
 */
export function RevealSection() {
  const state = useLandingSample();
  const statement = state.status === "ready" ? state.sample.statement2 : null;

  return (
    <section aria-labelledby="reveal-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="reveal-title" className={`${H2} max-w-[22ch]`}>
          Close the week. Each consignor gets a statement.
        </h2>
        <p className={LEAD}>
          It opens with last week&rsquo;s balance, lists every line by Whatnot Order ID, subtracts what you paid, and ends with what&rsquo;s still owed.
          A late refund goes on the next statement; a closed one never changes.
        </p>
        <div className="mt-12" data-testid="landing-statement">
          {statement ? (
            <AnnotatedStatement v={statement} />
          ) : state.status === "error" ? (
            <p className="text-base text-negative">Sample statement couldn&apos;t load. {state.message}</p>
          ) : (
            <div className="h-[560px] max-w-[680px] rounded-md border border-line bg-surface" aria-hidden />
          )}
        </div>
        <p className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <Link
            href={DEMO_STATEMENT_HREF}
            onClick={() => track("cta_demo_click", { location: "reveal" })}
            className="type-label text-base text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
          >
            Open this statement in the demo
          </Link>
          <span className="text-sm text-ink-3">Sample data. In the demo, statement #2 is still open, so you can close it yourself.</span>
        </p>
      </div>
    </section>
  );
}

function AnnotatedStatement({ v }: { v: StatementView }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<Partial<Record<NoteKey, number>>>({});

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      const base = wrap.getBoundingClientRect().top;
      const next: Partial<Record<NoteKey, number>> = {};
      const found = NOTES.flatMap((n) => {
        const el = wrap.querySelector<HTMLElement>(`[data-note="${n.key}"]`);
        if (!el) return [];
        const r = el.getBoundingClientRect();
        return [{ key: n.key, centre: r.top - base + r.height / 2 - 12 }];
      }).sort((a, b) => a.centre - b.centre);
      // keep notes from overlapping: each sits at least one note-height below the previous
      let floor = 0;
      for (const f of found) {
        const top = Math.max(f.centre, floor);
        next[f.key] = top;
        floor = top + 56;
      }
      setTops(next);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const refund = v.entries.find((e) => e.kind === "refund");
  const orderTarget = v.entries.find((e) => e.kind === "sale");
  const rules = v.ruleVersions.map((r) => `${bpsToPercentString(r.consignorBps)} of ${lowerFirst(BASE_LABELS[r.base])}`).join("; ");
  const closed = v.closedAt !== null;
  const payment = v.payouts[0];

  return (
    <div ref={wrapRef} className="relative lg:grid lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)] lg:gap-0">
      <article aria-label={`Sample statement #${v.number} for ${v.consignorName}`} className="rounded-md border border-line bg-surface">
        {/* label strip */}
        <header className="flex flex-wrap items-stretch justify-between gap-4 border-b border-line p-5 sm:p-6">
          <div data-note="strip" className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-3">
              Consignment statement #{v.number}
              {closed ? <Pill kind="closed" /> : <Pill kind="neutral" plain>Open</Pill>}
            </p>
            <p className="type-heading text-2xl">{v.consignorName}</p>
            <p className="text-sm text-ink-2 tnum">{formatPeriod(v.periodStart, v.periodEnd)}</p>
            {rules ? (
              <p className="text-sm text-ink-2">
                Split: <span className="tnum">{rules}</span>
              </p>
            ) : null}
          </div>
          <div className="flex min-w-[11rem] flex-col justify-between rounded-xs border-2 border-ink px-4 py-3 text-right">
            <span className="text-sm type-label text-ink-2">{closed ? "Still to pay" : "Closing balance"}</span>
            <MoneyValue cents={closed ? v.remaining : v.closingBalance} tone="consignor" size="3xl" className="type-display" />
          </div>
        </header>
        <table className="w-full text-table">
          <caption className="sr-only">
            Statement #{v.number}: opening balance, entries by Whatnot Order ID, payments and closing balance
          </caption>
          <thead>
            <tr className="bg-sunken text-left text-sm text-ink-2">
              <th scope="col" className="py-2 pl-5 pr-3 font-[550] sm:pl-6">
                Order
              </th>
              <th scope="col" className="hidden px-3 py-2 font-[550] md:table-cell">
                Item
              </th>
              <th scope="col" className="whitespace-nowrap py-2 pl-3 pr-5 text-right font-[550] sm:pr-6">
                Their share
              </th>
            </tr>
          </thead>
          <tbody>
            <SumLine label={`Opening balance (statement #${v.number - 1})`} cents={v.openingBalance} note="opening" />
            {v.entries.map((e, i) => (
              <EntryRow key={`${e.kind}-${e.lineId ?? i}-${e.transactionId ?? i}`} e={e} note={e === orderTarget ? "order" : e === refund ? "refund" : undefined} />
            ))}
            <SumLine label={`This week (${v.entries.length} ${v.entries.length === 1 ? "entry" : "entries"})`} cents={v.periodAmount} />
            {v.payouts.map((p) => (
              <SumLine key={p.id} label={`Payment ${formatDay(p.date)}, for #${v.number - 1}`} cents={p.amount} deduction note={p === payment ? "payment" : undefined} />
            ))}
            <SumLine label="Closing balance" cents={v.closingBalance} total note="closing" />
          </tbody>
        </table>
      </article>

      {/* desktop: leader-line notes positioned next to their targets */}
      <ul className="relative hidden lg:block" aria-label="What the statement shows">
        {NOTES.map((n) => {
          const top = tops[n.key];
          return (
            <li
              key={n.key}
              className="absolute left-0 right-0 flex items-start gap-3 transition-opacity duration-[var(--motion-base)]"
              style={{ top: top ?? 0, opacity: top === undefined ? 0 : 1 }}
            >
              <span aria-hidden className="mt-3 h-px w-14 shrink-0 border-t border-dotted border-ink-3" />
              <span aria-hidden className="-ml-3 mt-[9px] size-2 shrink-0 rounded-full bg-ink" />
              <span className="max-w-[28ch] text-base text-ink">{n.text}</span>
            </li>
          );
        })}
      </ul>

      {/* mobile + tablet: annotations become a short list */}
      <ul className="mt-6 space-y-2 border-l-2 border-ink pl-4 text-base text-ink lg:hidden">
        {NOTES.map((n) => (
          <li key={n.key}>{n.text}</li>
        ))}
      </ul>
    </div>
  );
}

function SumLine({ label, cents, deduction = false, total = false, note }: { label: string; cents: number; deduction?: boolean; total?: boolean; note?: NoteKey }) {
  return (
    <tr className={cn("align-top", total ? "border-t-2 border-ink" : "border-t border-line", !total && "bg-sunken/50")}>
      <th scope="row" colSpan={2} className={cn("py-2 pl-5 pr-3 text-left sm:pl-6", total ? "type-label text-ink" : "type-ui text-ink-2")}>
        <Target note={note}>{label}</Target>
      </th>
      <td className="py-2 pl-3 pr-5 text-right sm:pr-6">
        <MoneyValue cents={cents} size={total ? "lg" : "table"} tone={deduction ? "ink" : "consignor"} deduction={deduction} className={total ? "type-figure-lg" : undefined} />
      </td>
    </tr>
  );
}

function EntryRow({ e, note }: { e: SettlementEntry; note?: NoteKey }) {
  const isRefund = e.kind === "refund";
  return (
    <tr className={cn("border-t border-line align-top", isRefund && "shadow-[inset_3px_0_0_var(--color-negative)]")}>
      <td className="py-2 pl-5 pr-3 sm:pl-6">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <Target note={note}>
            <span className="order-id type-figure whitespace-nowrap">{e.orderId ?? "—"}</span>
          </Target>
          <span className="whitespace-nowrap text-sm text-ink-3 tnum">{formatDay(e.date)}</span>
        </span>
        <span className="mt-0.5 block text-sm text-ink-2 md:hidden">
          <span className="line-clamp-1">{e.title}</span>
          {isRefund ? (
            <span className="mt-1 block">
              <Pill kind="refund">Late refund</Pill>
            </span>
          ) : null}
        </span>
      </td>
      <td className="hidden px-3 py-2 md:table-cell">
        <span className="line-clamp-1">{e.title}</span>
        {isRefund ? (
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <Pill kind="refund">Late refund</Pill>
            <span className="text-sm text-ink-2">Sale was on statement #1, at that sale&apos;s split</span>
          </span>
        ) : null}
      </td>
      <td className="py-2 pl-3 pr-5 text-right sm:pr-6">
        <MoneyValue cents={e.amount} size="table" tone="consignor" />
      </td>
    </tr>
  );
}

function Target({ note, children }: { note?: NoteKey; children: ReactNode }) {
  if (!note) return <>{children}</>;
  return (
    <span data-note={note} className="lg:rounded-xs lg:outline lg:outline-1 lg:outline-offset-2 lg:outline-dotted lg:outline-ink-3">
      {children}
    </span>
  );
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}
