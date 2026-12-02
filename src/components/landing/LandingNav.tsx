import { Logo } from "@/components/ui/Logo";
import { ACCOUNTS_LINK, BRAND_STATUS } from "@/lib/brand";
import { DemoLink } from "./TrackedLinks";
import { WRAP } from "./styles";

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
] as const;

export function LandingNav() {
  return (
    <header className="border-b border-line">
      <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
        <a href="#top" className="flex shrink-0 items-center gap-3 rounded-xs">
          <Logo className="h-7 sm:h-8" />
          <span className="hidden text-sm text-ink-3 lg:inline">{BRAND_STATUS}</span>
        </a>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  className="inline-flex h-10 items-center rounded-sm px-3 text-base text-ink-2 transition-colors duration-[var(--motion-fast)] hover:text-ink"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          {ACCOUNTS_LINK ? (
            <a
              href="/account"
              className="inline-flex h-10 items-center rounded-sm px-3 text-base text-ink-2 transition-colors duration-[var(--motion-fast)] hover:text-ink"
            >
              Log in
            </a>
          ) : null}
          <DemoLink location="nav" variant="secondary" size="sm">
            Try it with sample data
          </DemoLink>
        </nav>
      </div>
    </header>
  );
}
