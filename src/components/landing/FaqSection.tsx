import { BRAND_NAME } from "@/lib/brand";
import { H2, SECTION, WRAP } from "./styles";

const FAQ: { id?: string; q: string; a: string }[] = [
  {
    q: "Is this made by Whatnot?",
    a: `No. ${BRAND_NAME} is an independent tool and is not affiliated with or endorsed by Whatnot, Inc. It reads the CSV reports you download from Seller Hub.`,
  },
  {
    id: "faq-data",
    q: "Where does my data go?",
    a: "The demo runs on synthetic sample files and is saved in this browser's local storage. Where uploading your own file is turned on, it is read in your browser and buyer names and addresses are dropped on import. We count anonymous page views and demo events without cookies, and we're not collecting emails. Details are on the privacy page.",
  },
  {
    q: "Which files work?",
    a: "It's built for the Weekly Orders Report CSV from Whatnot Seller Hub (and spreadsheets saved as CSV). Compatibility with real Whatnot files is still being validated, so this public demo runs on synthetic sample files only and uploading your own file is turned off.",
  },
  {
    q: "What does “Estimated” mean?",
    a: "If your file has no fee columns, fees are estimated from Whatnot's published rates and marked “Estimated” everywhere they appear. Fees in your file always win. Profit is also marked incomplete until every item you own has a cost.",
  },
  {
    q: "Does it pay my consignors?",
    a: "No. It tells you what each consignor is owed and keeps the balance. You pay them the way you already do, then record the payment against their statement.",
  },
  {
    q: "What happens when a refund comes after I've paid a consignor?",
    a: "The refund is matched to the original order and uses that sale's split. The week you closed doesn't change: their share of the refund goes on the next statement, and a negative balance carries forward.",
  },
  {
    q: `Will ${BRAND_NAME} do my 1099s?`,
    a: "No. It keeps a record of what you recorded paying each consignor, on statements you can download as PDF or CSV for your tax preparer. It isn't tax or accounting advice.",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. The demo, weekly close, statements and exports all work on a phone. Uploading your own files is turned off in this public demo.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${SECTION} border-t border-line`}>
      <div className={`${WRAP} grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <h2 id="faq-title" className={`${H2} max-w-[12ch]`}>
          Questions sellers ask.
        </h2>
        <div className="border-t border-line">
          {FAQ.map((item) => (
            <details key={item.q} id={item.id} className="group scroll-mt-24 border-b border-line">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="size-4 shrink-0 text-ink-2 transition-transform duration-[var(--motion-base)] group-open:rotate-45"
                >
                  <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1.75" fill="none" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-[64ch] pb-5 text-base text-ink-2">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
