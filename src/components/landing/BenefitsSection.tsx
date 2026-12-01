"use client";
/**
 * Exactly the five differentiators from PROJECT_STATE.md "Strategic frame". Each inline proof is a
 * product component fed by the engine run on the sample files (no hand-typed figures).
 */
import type { ReactNode } from "react";
import { BASE_LABELS, bpsToPercentString } from "@/core";
import { MoneyValue } from "@/components/ui/MoneyValue";
import { Pill } from "@/components/ui/Pill";
import { useLandingSample } from "./sample-data";
import { H2, SECTION, WRAP } from "./styles";

export function BenefitsSection() {
  const state = useLandingSample();
  const s = state.status === "ready" ? state.sample : null;

  const consignors = s?.statementLedger.consignors ?? [];
  const late = s?.statement?.lines.find((l) => l.clawback > 0);
  const traced = s?.statement?.lines.find((l) => l.feeSource === "file" && l.clawback === 0);
  const rule = s?.statement?.consignor.rule;
  const rec = s?.ledger.reconciliation;

  const items: { title: string; body: string; proof: ReactNode }[] = [
    {
      title: "Every consignor, one upload.",
      body: "Statements for all your consignors come from the same weekly file, each with its own balance across every week you import.",
      proof: consignors.length ? (
        <span className="flex flex-wrap gap-2">
          {consignors.map((c) => (
            <Pill key={c.consignor.id} kind="consignor">
              {c.consignor.name}
            </Pill>
          ))}
        </span>
      ) : null,
    },
    {
      title: "Late refunds handled.",
      body: "A refund that lands in a later week attaches to the original sale and goes on that consignor's next statement. Closed weeks don't change.",
      proof: late ? (
        <span className="flex flex-wrap items-center gap-2">
          <Pill kind="clawback">Late refund</Pill>
          <MoneyValue cents={late.clawback} deduction size="base" />
          <span className="order-id text-sm text-ink-2">{late.line.orderId}</span>
        </span>
      ) : null,
    },
    {
      title: "Traceable to the order.",
      body: "Every statement line shows its Whatnot Order ID, and the split rule is printed on the statement in words.",
      proof:
        traced && rule ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="order-id rounded-xs border border-line bg-sunken px-2 py-0.5 text-sm type-figure">
              {traced.line.orderId}
            </span>
            <Pill kind="file" />
            <span className="text-sm text-ink-2">
              {bpsToPercentString(rule.consignorBps)} of {BASE_LABELS[rule.base].toLowerCase()}
            </span>
          </span>
        ) : null,
    },
    {
      title: "Ties out to your report.",
      body: "When your file has the net amount column, totals match it to the cent, or show you the lines that don't.",
      proof:
        rec && rec.available ? (
          <span className="flex flex-wrap items-center gap-2 text-sm">
            <Pill kind={rec.difference === 0 ? "complete" : "review"}>
              {rec.difference === 0 ? "Ties out" : "Differs"}
            </Pill>
            <span className="text-ink-2">
              File <MoneyValue cents={rec.fileTotal} tone="ink" /> {rec.difference === 0 ? "=" : "≠"} ours{" "}
              <MoneyValue cents={rec.computedTotal} tone="ink" />
            </span>
          </span>
        ) : null,
    },
    {
      title: "Nothing to install, no account to try.",
      body: "No browser extension and no sign-up. The file is read in your browser, and buyer columns are dropped on import.",
      proof: (
        <span className="text-sm text-ink-2">
          <span className="order-id line-through">BUYER_NAME</span> Buyer columns dropped
        </span>
      ),
    },
  ];

  return (
    <section aria-labelledby="benefits-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="benefits-title" className={`${H2} max-w-[18ch]`}>
          Built for the Monday after the show.
        </h2>
        <ul className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
          {items.map((it) => (
            <li key={it.title} className="border-t border-line pt-5">
              <h3 className="text-lg font-[650]">{it.title}</h3>
              <p className="mt-1.5 max-w-[52ch] text-base text-ink-2">{it.body}</p>
              <div className="mt-3 min-h-7">{it.proof}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
