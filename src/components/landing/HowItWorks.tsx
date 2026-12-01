import { DemoLink } from "./TrackedLinks";
import { H2, SECTION, WRAP } from "./styles";

const STEPS = [
  {
    title: "Import",
    body: "Download the Weekly Orders Report in Seller Hub (Financials, then Statements) and drop the CSV in. Rows you already imported are skipped.",
  },
  {
    title: "Review",
    body: "Items tagged [TAG] go to their consignor. Anything that would make a statement wrong, like a missing item cost, is listed with a fix.",
  },
  {
    title: "Close",
    body: "Close each consignor's week, or all ready ones at once. A closed statement never changes; a late refund goes on the next one.",
  },
  {
    title: "Share",
    body: "Download the statement as PDF or CSV, or copy a text summary, and send it the way you already do. Nothing is emailed for you.",
  },
  {
    title: "Record payment",
    body: "Record what you paid and how. We don't move money; the statement shows what's still owed until it's paid.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="how-title" className={`${H2} max-w-[20ch]`}>
          The weekly loop, in five steps.
        </h2>
        <ol className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-5" data-testid="how-loop">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t-2 border-ink pt-4">
              <span className="type-figure-lg block text-3xl text-ink-3" aria-hidden>
                {i + 1}
              </span>
              <h3 className="type-heading mt-3 text-xl">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </h3>
              <p className="mt-2 text-base text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12">
          <DemoLink location="how_it_works">Try it with sample data</DemoLink>
        </div>
      </div>
    </section>
  );
}
