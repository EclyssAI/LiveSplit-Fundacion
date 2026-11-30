import { BRAND_NAME, BRAND_STATUS, DISCLAIMER, NOT_ADVICE } from "@/lib/brand";
import { WRAP } from "./styles";

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className={`${WRAP} grid gap-8 py-12 md:grid-cols-[minmax(0,1fr)_auto]`}>
        <div className="max-w-[68ch] space-y-3 text-sm text-ink-2">
          <p className="type-heading text-lg text-ink">{BRAND_NAME}</p>
          <p>
            {BRAND_NAME} is a working name for a {BRAND_STATUS.toLowerCase()}.
          </p>
          <p>{DISCLAIMER}</p>
          <p>{NOT_ADVICE}</p>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 md:flex-col">
            <li>
              <a className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink" href="#faq-data">
                Privacy: your data in the demo
              </a>
            </li>
            <li>
              <a className="text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink" href="#faq">
                Questions
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
