"use client";
import { useEffect, useRef } from "react";
import { BRAND_NAME, BRAND_STATUS, EARLY_ACCESS_CTA, INTEREST_OPEN, PROPOSED_PRICE } from "@/lib/brand";
import { track } from "@/lib/analytics";
import { InterestForm } from "./InterestForm";
import { H2, LEAD, SECTION, WRAP } from "./styles";

const INCLUDED = [
  "Weekly CSV uploads, every week kept.",
  "Weekly statement close and payment records.",
  "All consignors and statements.",
  "Late-refund clawback.",
  "PDF and CSV exports.",
  "Per-show results.",
] as const;

export function PricingSection() {
  const ref = useRef<HTMLElement>(null);

  // pricing_view: once, when the section is first on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          track("pricing_view");
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id="pricing"
      data-testid="pricing-section"
      aria-labelledby="pricing-title"
      className={`${SECTION} border-t border-line`}
    >
      <div className={`${WRAP} grid gap-10 lg:grid-cols-12 lg:gap-12`}>
        <div className="lg:col-span-5">
          <h2 id="pricing-title" className={`${H2} max-w-[18ch]`}>
            One plan. Planned price: $9.99/mo.
          </h2>
          <p className={LEAD}>
            The demo is free to use now. Nothing is charged during the prototype.{" "}
            {INTEREST_OPEN
              ? "Join the early-access list and we'll email you once, when paid plans open."
              : "The early-access list is closed for now."}
          </p>
          <div className="mt-8 flex max-w-[44ch] gap-3 rounded-sm bg-warning-soft p-4 text-warning">
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none" aria-hidden className="mt-0.5 shrink-0">
              <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.5v4.25" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="8" cy="11.25" r="1" fill="currentColor" />
            </svg>
            <p className="text-base">
              <strong className="font-[650]">{BRAND_STATUS}.</strong> Nothing is for sale yet. The price shown is the
              one we plan to charge.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="max-w-[600px] rounded-md border border-line bg-surface">
            <div className="grid gap-6 p-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:p-8">
              <div>
                <p className="type-heading text-xl">{BRAND_NAME}</p>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
                  <span className="type-display text-[3rem] leading-none tnum">{PROPOSED_PRICE}</span>
                  <span className="text-lg text-ink-2">/month, planned</span>
                </p>
                <p className="mt-2 text-sm text-ink-2">
                  Or <span className="tnum">$99</span> a year. No card needed.
                </p>
              </div>
              <ul className="space-y-2 text-base">
                {INCLUDED.map((i) => (
                  <li key={i} className="flex gap-2">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="mt-1 shrink-0 text-kept">
                      <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {i}
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-line p-6 sm:p-8">
              <h3 className="type-heading text-xl">
                {EARLY_ACCESS_CTA}. Planned price, nothing charged now.
              </h3>
              <InterestForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
