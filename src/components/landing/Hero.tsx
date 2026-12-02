import { EARLY_ACCESS_CTA, EARLY_ACCESS_NOTE } from "@/lib/brand";
import { HeroDemo } from "./HeroDemo";
import { DemoLink, PricingLink } from "./TrackedLinks";
import { WRAP } from "./styles";

/** Trust facts next to the CTA (BRAND_KIT §5.3): plain, separate lines, no badges. */
const TRUST_FACTS = ["Sample data only.", "No account, no browser extension.", "Not affiliated with Whatnot, Inc."] as const;

/** Headline + subhead from docs/marketing/POSITIONING.md ("Recommended landing hero"). */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pb-16 pt-10 lg:pb-24 lg:pt-16">
      <div className={`${WRAP} grid items-start gap-10 lg:grid-cols-12 lg:gap-12`}>
        <div className="lg:col-span-5 lg:pt-6">
          <h1
            id="hero-title"
            className="type-display text-[clamp(2.25rem,1.2rem+4.2vw,4.25rem)] leading-[0.98] [text-wrap:wrap] lg:text-[clamp(2.5rem,0.6rem+2.45vw,3.25rem)]"
          >
            <span className="block">One Whatnot report in.</span>
            <span className="block">Every consignor statement out.</span>
          </h1>
          <p className="mt-6 max-w-[38ch] text-lg text-ink-2">
            Upload your Weekly Orders Report and get a statement for each consignor: every line tied to a Whatnot Order
            ID, your split printed on it, and late refunds on the next statement.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <DemoLink location="hero" testId="cta-demo">
              Try the live demo
            </DemoLink>
            <PricingLink location="hero">{EARLY_ACCESS_CTA}</PricingLink>
          </div>
          <p className="mt-3 max-w-[56ch] text-sm text-ink-3">{EARLY_ACCESS_NOTE}</p>
          <ul aria-label="Before you try it" className="mt-5 space-y-1 text-base text-ink-2" data-testid="hero-trust">
            {TRUST_FACTS.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className="mt-1 shrink-0 text-ink-3">
                  <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-3" data-testid="compat-notice">Compatibility with real Whatnot files is still being validated.</p>
        </div>
        <div className="lg:col-span-7">
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}
