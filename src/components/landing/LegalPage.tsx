import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { BRAND_STATUS } from "@/lib/brand";
import { LandingFooter } from "./LandingFooter";
import { WRAP } from "./styles";

export const LEGAL_EFFECTIVE_DATE = "December 2, 2026";
export const LEGAL_CONTACT =
  "Questions, refunds or deletion requests: contact details will be published here before the early-access list or subscriptions open.";

/** Static trust page (/privacy, /terms): Graded typography, 640px prose column, landing nav and footer. */
export function LegalPage({ title, children, showUpdated = true }: { title: string; children: ReactNode; showUpdated?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
          <Link href="/" className="flex shrink-0 items-center gap-3 rounded-xs">
            <Logo className="h-7 sm:h-8" />
            <span className="hidden text-sm text-ink-3 lg:inline">{BRAND_STATUS}</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-sm px-3 text-base text-ink-2 transition-colors duration-[var(--motion-fast)] hover:text-ink"
          >
            Back to home
          </Link>
        </div>
      </header>
      <main id="main" className="flex-1">
        <article className={`${WRAP} py-12 lg:py-16`}>
          <div className="max-w-[640px]">
            <h1 className="type-display text-[clamp(2rem,1.4rem+2.6vw,3rem)] leading-[1.04]">{title}</h1>
            {showUpdated ? (
              <p className="mt-3 text-sm text-ink-3">
                Last updated: <time dateTime="2026-12-02">{LEGAL_EFFECTIVE_DATE}</time>
              </p>
            ) : null}
            <div className="mt-10 space-y-6 text-base text-ink-2 [&_h2]:type-heading [&_h2]:text-lg [&_h2]:text-ink [&_strong]:font-[650] [&_strong]:text-ink">
              {children}
            </div>
          </div>
        </article>
      </main>
      <LandingFooter />
    </div>
  );
}

/** One titled paragraph group. */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-5">
      <h2>{title}</h2>
      <div className="mt-2 space-y-3">{children}</div>
    </section>
  );
}
