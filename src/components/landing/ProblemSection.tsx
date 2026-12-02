import { BRAND_NAME } from "@/lib/brand";
import { H2, SECTION, WRAP } from "./styles";

const POINTS = [
  {
    statement: "Your payout isn't your profit.",
    consequence:
      `Fees, seller-paid shipping on giveaways, refunds and the cost of the card all come out after the sale. Whatnot's fee terms keep changing, so ${BRAND_NAME} uses the fees in your file and labels anything it has to estimate.`,
  },
  {
    statement: "The report doesn't know who owns what.",
    consequence: "There's no consignor column, so every show ends with matching items to people by hand.",
  },
  {
    statement: "Refunds show up late.",
    consequence: "A refund in next week's file can hit a sale you already paid out. Someone has to claw that back.",
  },
] as const;

export function ProblemSection() {
  return (
    <section aria-labelledby="problem-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="problem-title" className={`${H2} max-w-[18ch]`}>
          Whatnot pays you. Splitting it is your job.
        </h2>
        <dl className="mt-10 grid max-w-[980px] gap-x-12 gap-y-6 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          {POINTS.map((p) => (
            <div key={p.statement} className="contents">
              <dt className="type-heading text-xl md:border-t md:border-line md:pt-5">{p.statement}</dt>
              <dd className="-mt-4 text-lg text-ink-2 md:mt-0 md:border-t md:border-line md:pt-5">{p.consequence}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
