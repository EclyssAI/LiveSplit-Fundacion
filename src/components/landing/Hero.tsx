import { HeroDemo } from "./HeroDemo";
import { DemoLink, PricingLink } from "./TrackedLinks";
import { WRAP } from "./styles";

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
            <PricingLink location="hero">Get early access — $9.99/month</PricingLink>
          </div>
          <p className="mt-4 text-sm text-ink-3">No account. No extension. Synthetic sample data.</p>
          <p className="mt-1 text-sm text-ink-3" data-testid="compat-notice">Compatibility with real Whatnot files is still being validated.</p>
        </div>
        <div className="lg:col-span-7">
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}
