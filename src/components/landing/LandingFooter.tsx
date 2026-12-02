import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { BRAND_NAME, BRAND_STATUS, BRAND_TAGLINE, DISCLAIMER, NOT_ADVICE } from "@/lib/brand";
import { WRAP } from "./styles";

const LINK = "text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink";

export function LandingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className={`${WRAP} grid gap-8 py-12 md:grid-cols-[minmax(0,1fr)_auto]`}>
        <div className="max-w-[68ch] space-y-3 text-sm text-ink-2">
          <Logo className="h-8" />
          <p className="type-heading pt-1 text-lg text-ink">{BRAND_TAGLINE}</p>
          <p>
            {BRAND_NAME} is a {BRAND_STATUS.toLowerCase()}.
          </p>
          <p>{DISCLAIMER}</p>
          <p>{NOT_ADVICE}</p>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 md:flex-col">
            <li>
              <Link className={LINK} href="/privacy">
                Privacy
              </Link>
            </li>
            <li>
              <Link className={LINK} href="/terms">
                Terms
              </Link>
            </li>
            <li>
              <Link className={LINK} href="/#faq">
                Questions
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
