"use client";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BASE_LABELS, bpsToPercentString, type ConsignorResult, type LineResult } from "@/core";
import { MoneyValue } from "@/components/ui/MoneyValue";
import { Pill } from "@/components/ui/Pill";
import { track } from "@/lib/analytics";
import { useLandingSample } from "./sample-data";
import { formatDay, formatPeriod } from "./format";
import { DEMO_STATEMENT_HREF } from "./TrackedLinks";
import { H2, LEAD, SECTION, WRAP } from "./styles";

type NoteKey = "strip" | "order" | "refund" | "balance";

const NOTES: { key: NoteKey; text: string }[] = [
  { key: "strip", text: "Who, which week, which rule." },
  { key: "balance", text: "One balance across every week you import." },
  { key: "order", text: "Every line is a Whatnot Order ID." },
  { key: "refund", text: "Late refund from the next week's file, clawed back automatically." },
];

const VISIBLE_LINES = 7;

export function RevealSection() {
  const state = useLandingSample();
  const statement = state.status === "ready" ? state.sample.statement : null;

  return (
    <section aria-labelledby="reveal-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="reveal-title" className={`${H2} max-w-[20ch]`}>
          One upload. A statement for every consignor.
        </h2>
        <p className={LEAD}>
          Each statement lists the Whatnot Order ID for every line, prints the split rule in words, and carries the
          balance into next week.
        </p>
        <div className="mt-12">
          {statement ? (
            <AnnotatedStatement cr={statement} />
          ) : state.status === "error" ? (
            <p className="text-base text-negative">Sample statement couldn&apos;t load. {state.message}</p>
          ) : (
            <div className="h-[420px] max-w-[680px] rounded-md border border-line bg-surface" aria-hidden />
          )}
        </div>
        <p className="mt-8">
          <Link
            href={DEMO_STATEMENT_HREF}
            onClick={() => track("cta_demo_click", { location: "reveal" })}
            className="type-label text-base text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
          >
            Open this statement in the demo
          </Link>
        </p>
      </div>
    </section>
  );
}

function AnnotatedStatement({ cr }: { cr: ConsignorResult }) {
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
        floor = top + 64;
      }
      setTops(next);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const refundLine = cr.lines.find((l) => l.clawback > 0 || l.refundFromAdjustments > 0);
  const orderTarget = cr.lines.find((l) => l !== refundLine);
  const shown = cr.lines.slice(0, VISIBLE_LINES);
  const rule = cr.consignor.rule;
  const ruleText = `${bpsToPercentString(rule.consignorBps)} of ${lowerFirst(BASE_LABELS[rule.base])}`;
  const dates = cr.lines.map((l) => l.line.date).filter((d): d is string => !!d).sort();

  return (
    <div ref={wrapRef} className="relative lg:grid lg:grid-cols-[minmax(0,680px)_minmax(0,1fr)] lg:gap-0">
      <div className="relative">
        <article
          aria-label={`Sample statement for ${cr.consignor.name}`}
          className="relative max-h-[600px] overflow-hidden sm:max-h-[520px] rounded-md border border-line bg-surface"
        >
          {/* label strip */}
          <header className="flex flex-wrap items-stretch justify-between gap-4 border-b border-line p-5 sm:p-6">
            <div data-note="strip" className="min-w-0 space-y-1">
              <p className="text-sm text-ink-3">Consignment statement</p>
              <p className="type-heading text-2xl">{cr.consignor.name}</p>
              <p className="text-sm text-ink-2 tnum">{formatPeriod(dates[0] ?? null, dates[dates.length - 1] ?? null)}</p>
              <p className="text-sm text-ink-2">
                Split: <span className="tnum">{ruleText}</span>
              </p>
            </div>
            <div
              data-note="balance"
              className="flex min-w-[11rem] flex-col justify-between rounded-xs border-2 border-ink px-4 py-3 text-right"
            >
              <span className="text-sm type-label text-ink-2">Balance owed</span>
              <MoneyValue cents={cr.balance} tone="consignor" size="3xl" className="type-display" />
            </div>
          </header>
          <table className="w-full text-table">
            <caption className="sr-only">Statement lines (first {VISIBLE_LINES})</caption>
            <thead>
              <tr className="bg-sunken text-left text-sm text-ink-2">
                <th scope="col" className="py-2 pl-5 pr-3 font-[550] sm:pl-6">
                  Order
                </th>
                <th scope="col" className="hidden px-3 py-2 font-[550] md:table-cell">
                  Item
                </th>
                <th scope="col" className="px-3 py-2 text-right font-[550]">
                  Sale
                </th>
                <th scope="col" className="whitespace-nowrap py-2 pl-3 pr-5 text-right font-[550] sm:pr-6">
                  Their share
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <StatementRow
                  key={l.line.id}
                  l={l}
                  isRefund={l === refundLine}
                  note={l === orderTarget ? "order" : l === refundLine ? "refund" : undefined}
                />
              ))}
            </tbody>
          </table>
        </article>
        {/* canvas-colour mask that crops the statement (covers its bottom border too); not decoration */}
        <div aria-hidden className="pointer-events-none absolute -inset-x-px -bottom-px h-28 bg-linear-to-b from-canvas/0 to-canvas" />
      </div>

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
              <span className="max-w-[26ch] text-base text-ink">{n.text}</span>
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

function StatementRow({
  l,
  isRefund,
  note,
}: {
  l: LineResult;
  isRefund: boolean;
  note?: NoteKey;
}) {
  return (
    <tr className="border-t border-line align-top">
      <td className="py-3 pl-5 pr-3 sm:pl-6">
        <Target note={note}>
          <span className="order-id type-figure whitespace-nowrap">{l.line.orderId}</span>
        </Target>
        <span className="block text-sm text-ink-3 tnum">{formatDay(l.line.date)}</span>
        <span className="mt-1 block text-sm text-ink-2 md:hidden">{l.line.title}</span>
      </td>
      <td className="hidden px-3 py-3 md:table-cell">
        <span className="block">{l.line.title}</span>
        {isRefund ? (
          <span className="mt-1.5 flex flex-wrap items-center gap-2">
            <Pill kind="clawback">
              Late refund <MoneyValue cents={l.clawback} deduction className="ml-1" />
            </Pill>
            <span className="text-sm text-ink-2">
              Refund <MoneyValue cents={l.refundFromAdjustments} deduction tone="ink-2" /> in next week&apos;s file
            </span>
          </span>
        ) : null}
      </td>
      <td className="px-3 py-3 text-right">
        <MoneyValue cents={l.gross} size="table" />
      </td>
      <td className="py-3 pl-3 pr-5 text-right sm:pr-6">
        <MoneyValue cents={l.consignorShare} size="table" tone="consignor" />
        {isRefund ? (
          <span className="mt-1 block md:hidden">
            <Pill kind="clawback">Late refund</Pill>
          </span>
        ) : null}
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
