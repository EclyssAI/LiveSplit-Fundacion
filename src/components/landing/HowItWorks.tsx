import { DemoLink } from "./TrackedLinks";
import { H2, SECTION, WRAP } from "./styles";

const STEPS = [
  {
    title: "Upload",
    body: "Export the weekly orders report from Seller Hub and drop the CSV in. Import one weekly file at a time; rows you already imported are skipped.",
  },
  {
    title: "Understand",
    body: "Columns are matched for you. Rows that would make the numbers wrong are flagged, one by one.",
  },
  {
    title: "Split",
    body: "Tag consignor items with [TAG] in the title, or assign them. Set each split; a change starts on the date you pick and never rewrites a closed week.",
  },
  {
    title: "Report",
    body: "Close each consignor's week, share the statement as PDF or CSV, and record what you paid. See what you kept per show.",
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className={`${SECTION} border-t border-line`}>
      <div className={WRAP}>
        <h2 id="how-title" className={`${H2} max-w-[20ch]`}>
          From CSV to statements in four steps.
        </h2>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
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
