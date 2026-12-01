import { DemoLink, PricingLink } from "./TrackedLinks";
import { SECTION, WRAP } from "./styles";

export function FinalCta() {
  return (
    <section aria-labelledby="final-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="final-title" className="type-display max-w-[16ch] text-[clamp(2.25rem,1.4rem+3.6vw,4rem)] leading-[1.02]">
          Run last week&apos;s show through it.
        </h2>
        <p className="mt-5 max-w-[48ch] text-lg text-ink-2">
          Sample data loads in one click. Your own weekly CSV is the next drop.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <DemoLink location="final_cta">Try it with sample data</DemoLink>
          <PricingLink location="final_cta">Get early access — $9.99/month</PricingLink>
        </div>
      </div>
    </section>
  );
}
