import { EARLY_ACCESS_CTA, EARLY_ACCESS_NOTE } from "@/lib/brand";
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
          <PricingLink location="final_cta">{EARLY_ACCESS_CTA}</PricingLink>
        </div>
        <p className="mt-3 max-w-[56ch] text-sm text-ink-3">{EARLY_ACCESS_NOTE}</p>
      </div>
    </section>
  );
}
