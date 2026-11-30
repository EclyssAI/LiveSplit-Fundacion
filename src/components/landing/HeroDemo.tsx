"use client";
/**
 * The landing's one orchestrated moment: a real excerpt of the sample weekly CSV is "understood"
 * and then split, using the real engine on a LOCAL copy of the demo workspace. The visitor can
 * then change Marcus's split and base, and every figure is recomputed by computeLedger.
 * The visitor's own workspace (localStorage) is never read or written here.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  computeLedger,
  DEMO_FILES,
  updateConsignor,
  type Ledger,
  type SplitBase,
  type SplitRule,
} from "@/core";
import { cn } from "@/components/ui/cn";
import { displayMoney, MoneyValue } from "@/components/ui/MoneyValue";
import { Pill } from "@/components/ui/Pill";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SplitRail } from "@/components/ui/SplitRail";
import { prefersReducedMotion } from "@/components/ui/useTally";
import { formatPeriod } from "./format";
import { useLandingSample, type LandingSample } from "./sample-data";

type Phase = "waiting" | "raw" | "understood" | "split";

const COLUMNS = [
  { key: "ORDER_ID", numeric: false, mobile: true },
  { key: "LISTING_TITLE", numeric: false, mobile: true },
  { key: "BUYER_NAME", numeric: false, mobile: true },
  { key: "POST_COUPON_PRICE", numeric: true, mobile: false },
  { key: "COMMISSION_FEE", numeric: true, mobile: false },
  { key: "TRANSACTION_AMOUNT", numeric: true, mobile: true },
] as const;

/** Rows of the real file shown in the excerpt; the second flag hides the row on small screens. */
const EXCERPT: { orderId: string; type?: string; mobile: boolean }[] = [
  { orderId: "SYN-41001", mobile: true },
  { orderId: "SYN-41003", mobile: false },
  { orderId: "SYN-41013", mobile: true },
  { orderId: "SYN-41017", mobile: true },
  { orderId: "SYN-41019", mobile: false },
  { orderId: "SYN-41002", type: "ORDER_REFUND", mobile: true },
];

const SPLIT_PRESETS = [
  { value: "6000", label: "60/40" },
  { value: "7000", label: "70/30" },
  { value: "8000", label: "80/20" },
] as const;

const BASE_OPTIONS = [
  { value: "gross", label: "Sale price", description: "Split the sale price minus refunds" },
  { value: "after_fees", label: "After fees", description: "Split the sale price minus refunds and platform fees" },
] as const satisfies readonly { value: SplitBase; label: string; description: string }[];

const BASE_WORDS: Record<SplitBase, string> = {
  gross: "on sale price",
  after_fees: "after fees",
  after_fees_and_costs: "after fees and item costs",
};

export function HeroDemo() {
  const state = useLandingSample();
  return (
    <div
      className="relative rounded-md border border-line bg-surface p-4 sm:p-6"
      aria-label="Live demo with sample data"
      role="region"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Pill kind="sample" />
        <span className="text-sm text-ink-3">Runs in this page. Nothing is saved.</span>
      </div>
      {state.status === "ready" ? (
        <DemoStage sample={state.sample} />
      ) : state.status === "error" ? (
        <p className="py-16 text-base text-negative" role="alert">
          The sample file couldn&apos;t load. Reload the page to try again. ({state.message})
        </p>
      ) : (
        <p className="py-24 text-base text-ink-2" aria-live="polite">
          Reading <span className="order-id">{DEMO_FILES.week46.name}</span>…
        </p>
      )}
    </div>
  );
}

function DemoStage({ sample }: { sample: LandingSample }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("waiting");
  const marcus = sample.workspace.consignors[0];
  const initialRule: SplitRule = marcus?.rule ?? { consignorBps: 7000, base: "after_fees" };
  const [rule, setRule] = useState<SplitRule>(initialRule);

  // Start the sequence once, when the panel is half in view (instant final state on reduced motion).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const timers: number[] = [];
    const start = () => {
      if (prefersReducedMotion()) {
        setPhase("split");
        return;
      }
      setPhase("raw");
      timers.push(window.setTimeout(() => setPhase("understood"), 600));
      timers.push(window.setTimeout(() => setPhase("split"), 1200));
    };
    if (typeof IntersectionObserver === "undefined") {
      timers.push(window.setTimeout(() => setPhase("split"), 0));
      return () => timers.forEach((t) => clearTimeout(t));
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Rail draws row by row (each bar grows from its start point, staggered 150ms).
  useEffect(() => {
    if (phase !== "split" || prefersReducedMotion()) return;
    const bars = railRef.current?.querySelectorAll<HTMLElement>("tbody tr td:nth-child(2) span.absolute.inset-y-0");
    const rows = railRef.current?.querySelectorAll<HTMLElement>("tbody tr");
    const anims: Animation[] = [];
    rows?.forEach((row, i) => {
      anims.push(
        row.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: i * 150, easing: "ease-out", fill: "backwards" }),
      );
    });
    bars?.forEach((bar, i) => {
      anims.push(
        bar.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
          duration: 420,
          delay: i * 150,
          easing: "cubic-bezier(0.25, 1, 0.5, 1)",
          fill: "backwards",
        }),
      );
    });
    return () => anims.forEach((a) => a.cancel());
  }, [phase]);

  const changed = rule.consignorBps !== initialRule.consignorBps || rule.base !== initialRule.base;
  const ledger: Ledger = useMemo(() => {
    if (!marcus || !changed) return sample.ledger;
    return computeLedger(updateConsignor(sample.workspace, marcus.id, { rule }));
  }, [sample, marcus, rule, changed]);

  const t = ledger.totals;
  const marcusResult = ledger.consignors.find((c) => c.consignor.id === marcus?.id);
  const keptDelta = t.estimatedProfit - sample.ledger.totals.estimatedProfit; // display delta of two engine totals
  const presetLabel = SPLIT_PRESETS.find((p) => Number(p.value) === rule.consignorBps)?.label ?? "";

  const refundCount = sample.ledger.adjustments.filter((a) => a.adjustment.kind === "refund").length;
  const consignorItems = sample.ledger.consignors.reduce((n, c) => n + c.itemsSold, 0);
  const dates = sample.ledger.lines.map((l) => l.line.date).filter((d): d is string => !!d).sort();
  const shows = sample.ledger.byShow.map((s) => s.show);

  const split = phase === "split";
  const understood = phase === "understood" || split;

  return (
    <div ref={stageRef}>
      <div className="grid [grid-template-areas:'stage']">
        {/* Layer 1: the raw file, then understood */}
        <div
          className={cn(
            "[grid-area:stage] transition-opacity duration-300",
            split ? "pointer-events-none opacity-0" : "opacity-100",
          )}
          aria-hidden={split}
          inert={split}
        >
          <Excerpt sample={sample} understood={understood} />
        </div>

        {/* Layer 2: summary + Split Rail */}
        <div
          className={cn("[grid-area:stage]", split ? "visible" : "invisible")}
          aria-hidden={!split}
          inert={!split}
        >
          <p className="type-heading text-lg tnum">
            {plural(t.orders, "order")}, {plural(refundCount, "refund")}, {plural(consignorItems, "consignor item")}
          </p>
          <p className="mt-0.5 text-sm text-ink-2">
            {shows.length === 1 ? shows[0] : `${shows.length} shows`}, <span className="tnum">{formatPeriod(dates[0] ?? null, dates[dates.length - 1] ?? null)}</span>
          </p>
          <div ref={railRef} className="mt-5">
            <SplitRail
              sold={t.gross}
              fees={t.fees.total}
              refunds={t.refunds}
              sellerShipping={t.sellerShipping}
              consignors={t.consignorShare}
              itemCosts={t.itemCosts}
              expenses={t.expenses}
              tips={t.tips}
              otherAdjustments={t.otherAdjustments}
              kept={t.estimatedProfit}
              feesEstimated={t.feesEstimated > 0}
              missingCostCount={t.profitComplete ? 0 : t.ownLinesMissingCost}
              labels={{ shipping: "Shipping paid" }}
            />
          </div>
        </div>
      </div>

      {/* Interactive controls: appear when the rail is drawn */}
      <div
        className={cn(
          "mt-6 border-t border-line pt-5 transition-opacity duration-[var(--motion-base)]",
          split ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        inert={!split}
        aria-hidden={!split}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          <SegmentedControl
            label={`${marcus?.name.replace(/ \(sample\)$/, "") ?? "Consignor"}'s split`}
            options={SPLIT_PRESETS}
            value={(SPLIT_PRESETS.find((p) => Number(p.value) === rule.consignorBps)?.value ?? null)}
            onChange={(v) => setRule((r) => ({ ...r, consignorBps: Number(v) }))}
            data-testid="hero-split"
          />
          <SegmentedControl
            label="Split on"
            options={BASE_OPTIONS}
            value={rule.base === "gross" || rule.base === "after_fees" ? rule.base : null}
            onChange={(v) => setRule((r) => ({ ...r, base: v }))}
            data-testid="hero-base"
          />
        </div>
        <dl className="mt-5">
          <dt className="text-sm text-ink-2">{marcus?.name ?? "Consignor"} is owed for this week</dt>
          <dd>
            <MoneyValue cents={marcusResult?.owed ?? 0} tone="consignor" size="xl" animate data-testid="hero-owed" />
          </dd>
        </dl>
        <p className="mt-3 min-h-5 text-sm text-ink-2" aria-live="polite">
          {changed ? (
            <>
              You kept <MoneyValue cents={keptDelta} signed size="inherit" className="font-[650]" /> at {presetLabel}{" "}
              {BASE_WORDS[rule.base]}, compared with {SPLIT_PRESETS.find((p) => Number(p.value) === initialRule.consignorBps)?.label}{" "}
              {BASE_WORDS[initialRule.base]}.
              <span className="sr-only">
                {" "}
                {marcus?.name} is owed {displayMoney(marcusResult?.owed ?? 0)}. You kept {displayMoney(t.estimatedProfit)}.
              </span>
            </>
          ) : (
            <>Change the split and every figure is recalculated from the file.</>
          )}
        </p>
      </div>
    </div>
  );
}

function Excerpt({ sample, understood }: { sample: LandingSample; understood: boolean }) {
  const rows = EXCERPT.flatMap((ex) => {
    const raw = sample.raw.rows.find(
      (r) => r.ORDER_ID === ex.orderId && (ex.type ? r.TRANSACTION_TYPE === ex.type : r.TRANSACTION_TYPE !== "ORDER_REFUND"),
    );
    return raw ? [{ ex, raw }] : [];
  });

  return (
    <div>
      <div
        role="table"
        aria-label={`First rows of ${DEMO_FILES.week46.name}`}
        className="-mx-4 grid grid-cols-[auto_minmax(4.5rem,1fr)_auto_fit-content(7rem)] overflow-hidden border-y border-line text-sm type-dense sm:-mx-6 sm:grid-cols-[auto_minmax(5rem,1fr)_auto_fit-content(6rem)_fit-content(6rem)_fit-content(7rem)]"
      >
        <div role="row" className="contents">
          {COLUMNS.map((c) => (
            <div
              key={c.key}
              role="columnheader"
              className={cn(
                cellBase(c.key, understood),
                "self-stretch border-b border-line bg-sunken py-2 text-ink-2 whitespace-normal!",
                !c.mobile && "max-sm:hidden",
                c.key === "BUYER_NAME" && understood && "line-through",
                understood && c.numeric && "text-right",
              )}
            >
              {c.key.split("_").map((part, i) => (
                <span key={part}>
                  {i > 0 ? "_" : null}
                  {part}
                  <wbr />
                </span>
              ))}
            </div>
          ))}
        </div>
        {rows.map(({ ex, raw }) => {
          const line = sample.ledger.lines.find((l) => l.line.orderId === raw.ORDER_ID);
          const owner = line && line.owner !== "self" ? sample.workspace.consignors.find((c) => c.id === line.owner) : undefined;
          const isRefundRow = raw.TRANSACTION_TYPE === "ORDER_REFUND";
          const isGiveaway = !isRefundRow && !!line && line.gross === 0 && line.shippingCost > 0;
          const title = raw.LISTING_TITLE ?? "";
          return (
            <div key={`${raw.ORDER_ID}-${raw.TRANSACTION_TYPE}`} role="row" className={cn("contents", !ex.mobile && "max-sm:hidden")}>
              {COLUMNS.map((c) => {
                const value = raw[c.key] ?? "";
                let content: ReactNode = value;
                if (c.key === "ORDER_ID") content = <span className="order-id">{value}</span>;
                if (c.key === "LISTING_TITLE" && understood) {
                  const clean = owner ? title.replace(`[${owner.tag}]`, "").trim() : title;
                  content = (
                    <span className="flex min-w-0 flex-col items-start gap-1">
                      <span className="block w-full truncate">{isRefundRow ? `Refund for ${raw.ORDER_ID}` : clean}</span>
                      {owner ? <Pill kind="consignor">{owner.name}</Pill> : null}
                      {isGiveaway ? (
                        <Pill kind="neutral">
                          <span className="sm:hidden">You paid shipping</span>
                          <span className="max-sm:hidden">Giveaway: you paid shipping</span>
                        </Pill>
                      ) : null}
                      {isRefundRow ? <Pill kind="refund">Matched to the sale</Pill> : null}
                    </span>
                  );
                } else if (c.key === "LISTING_TITLE") {
                  content = <span className="block truncate">{title}</span>;
                }
                return (
                  <div
                    key={c.key}
                    role="cell"
                    className={cn(
                      cellBase(c.key, understood),
                      "border-b border-line py-2 text-ink",
                      !c.mobile && "max-sm:hidden",
                      understood && c.numeric && "text-right",
                    )}
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-ink-3">
        <span className="order-id break-all">{DEMO_FILES.week46.name}</span>
        <span className={cn("transition-opacity duration-300", understood ? "opacity-100" : "opacity-0")}>
          <span className="line-through">BUYER_NAME</span> Buyer columns dropped
        </span>
      </p>
    </div>
  );
}

function cellBase(key: string, understood: boolean): string {
  const buyer = key === "BUYER_NAME";
  return cn(
    "min-w-0 whitespace-nowrap px-1.5 first:pl-4 last:pr-4 sm:px-2 sm:first:pl-6 sm:last:pr-6",
    buyer && "overflow-hidden transition-[max-width,padding,opacity] duration-[600ms] ease-[var(--ease-in-out)]",
    buyer && (understood ? "max-w-0 px-0 opacity-0 sm:px-0" : "max-w-[4.5rem] truncate opacity-100 sm:max-w-[6.5rem]"),
    !buyer && key !== "LISTING_TITLE" && "tnum",
  );
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}
