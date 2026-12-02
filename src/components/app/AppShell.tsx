"use client";
import { PUBLIC_DEMO } from "@/lib/brand";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ButtonLink, cn, Logo, Pill, ToastProvider } from "@/components/ui";
import { BRAND_STATUS, DISCLAIMER, INTEREST_OPEN, NOT_ADVICE } from "@/lib/brand";
import { resetWorkspace, useWorkspace } from "@/lib/workspace-store";
import { StartOwnDataDialog } from "./StartOwnData";

type IconName = "overview" | "import" | "sales" | "consignors" | "settings";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/app", label: "Overview", icon: "overview" },
  { href: "/app/import", label: "Import", icon: "import" },
  { href: "/app/sales", label: "Sales", icon: "sales" },
  { href: "/app/consignors", label: "Consignors", icon: "consignors" },
  { href: "/app/settings", label: "Settings", icon: "settings" },
];

function NavIcon({ name }: { name: IconName }) {
  const p = { width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true as const };
  switch (name) {
    case "overview":
      // the rail motif: three stepped bars
      return (
        <svg {...p}>
          <path d="M3 5h14M7 10h8M3 15h7" strokeLinecap="round" strokeWidth="2.2" />
        </svg>
      );
    case "import":
      return (
        <svg {...p}>
          <path d="M10 3v9m0 0l-3.5-3.5M10 12l3.5-3.5M4 13.5V16h12v-2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "sales":
      return (
        <svg {...p}>
          <rect x="3" y="3.5" width="14" height="13" rx="1.5" />
          <path d="M3 8h14M3 12.5h14M8 8v8.5" />
        </svg>
      );
    case "consignors":
      return (
        <svg {...p}>
          <circle cx="7.5" cy="7" r="2.75" />
          <path d="M2.75 16c.5-2.6 2.4-4 4.75-4s4.25 1.4 4.75 4" strokeLinecap="round" />
          <path d="M13 4.5a2.6 2.6 0 010 5M14.5 12.2c1.5.5 2.5 1.8 2.8 3.8" strokeLinecap="round" />
        </svg>
      );
    case "settings":
      return (
        <svg {...p}>
          <path d="M4 6h7m4 0h1M4 14h1m4 0h7" strokeLinecap="round" />
          <circle cx="13" cy="6" r="2" />
          <circle cx="7" cy="14" r="2" />
        </svg>
      );
  }
}

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/app";
  const { ready, isDemo, storageWarning, workspace } = useWorkspace();
  const showDemo = ready && isDemo && workspace.lines.length > 0;
  const router = useRouter();
  const [askOwnData, setAskOwnData] = useState(false);
  const onImport = pathname === "/app/import";

  return (
    <ToastProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-ink px-4 py-2 text-surface focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
        {/* Desktop nav rail */}
        <aside className="no-print hidden border-r border-line bg-surface lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-8 px-4 py-6">
            <Link href="/" className="w-fit rounded-xs px-3">
              <Logo className="h-8" />
            </Link>
            <nav aria-label="App">
              <ul className="flex flex-col gap-0.5">
                {NAV.map((n) => {
                  const active = isActive(pathname, n.href);
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex h-10 items-center gap-3 rounded-sm px-3 text-base transition-colors duration-[var(--motion-fast)]",
                          active ? "bg-sunken type-label text-ink" : "text-ink-2 hover:bg-sunken hover:text-ink",
                        )}
                      >
                        {active ? <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-ink" /> : null}
                        <NavIcon name={n.icon} />
                        {n.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="mt-auto flex flex-col gap-2 border-t border-line px-3 pt-4 text-sm text-ink-3">
              <Link href="/#pricing" className="type-label text-ink underline-offset-4 hover:underline">
                {INTEREST_OPEN ? "Early-access list" : "Planned pricing"}
              </Link>
              <span>{BRAND_STATUS}</span>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          {/* Mobile top bar */}
          <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-surface px-4 lg:hidden">
            <Link href="/" className="touch-target flex items-center rounded-xs">
              <Logo className="h-7 min-[380px]:hidden" variant="mark" />
              <Logo className="hidden h-6 min-[380px]:block" />
            </Link>
            {/* one upload action at a time: hidden while the sample banner offers it, and on Import itself */}
            {!showDemo && !onImport ? (
              <Link
                href="/app/import"
                className="touch-target inline-flex h-10 items-center gap-2 rounded-sm border border-line-strong px-3 text-sm type-label text-ink"
              >
                <NavIcon name="import" />
                Upload CSV
              </Link>
            ) : null}
          </header>

          {showDemo ? (
            <div
              role="region"
              aria-label="Sample data notice"
              data-testid="demo-banner"
              className="no-print flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-ink bg-ink px-4 py-2.5 text-sm text-surface sm:px-8"
            >
              <Pill kind="sample" className="border border-surface/40">
                Sample data
              </Pill>
              <p className="hidden min-w-0 flex-1 sm:block">
                You&rsquo;re looking at sample data. Nothing here is a real seller or consignor.
                {PUBLIC_DEMO ? " Compatibility with real Whatnot files is still being validated." : null}
              </p>
              {PUBLIC_DEMO ? null : (
              <button
                type="button"
                data-testid="banner-own-data"
                onClick={() => setAskOwnData(true)}
                className="touch-target ml-auto inline-flex h-8 items-center rounded-sm bg-surface px-3 type-label text-ink hover:bg-sunken"
              >
                Use your own CSV
              </button>
              )}
            </div>
          ) : null}
          {storageWarning ? (
            <div role="status" className="border-b border-warning/30 bg-warning-soft px-4 py-2.5 text-sm text-warning sm:px-8">
              {storageWarning}
            </div>
          ) : null}

          <main id="main" tabIndex={-1} className="w-full max-w-[1200px] flex-1 px-4 pb-28 pt-6 outline-none sm:px-8 sm:pt-8 lg:pb-12">
            {children}
          </main>

          <footer className="w-full max-w-[1200px] border-t border-line px-4 pb-24 pt-6 text-sm text-ink-3 sm:px-8 lg:pb-8">
            <p className="max-w-[70ch]">{DISCLAIMER}</p>
            <p className="mt-1 max-w-[70ch]">{NOT_ADVICE}</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              <li>
                <Link href="/privacy" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
                  Terms
                </Link>
              </li>
            </ul>
          </footer>
        </div>
      </div>

      <StartOwnDataDialog
        open={askOwnData}
        onClose={() => setAskOwnData(false)}
        onConfirm={() => {
          resetWorkspace();
          setAskOwnData(false);
          router.push("/app/import");
        }}
      />

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="App"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="grid h-14 grid-cols-5">
          {NAV.map((n) => {
            const active = isActive(pathname, n.href);
            return (
              <li key={n.href} className="flex">
                <Link
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-1 flex-col items-center justify-center gap-0.5 text-sm leading-4 [font-stretch:88%]",
                    active ? "type-label text-ink" : "text-ink-2",
                  )}
                >
                  {active ? <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-ink" /> : null}
                  <NavIcon name={n.icon} />
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </ToastProvider>
  );
}

/** Page title row: h1 + optional meta + actions. */
export function PageHeader({ title, meta, actions }: { title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 sm:mb-8">
      <div className="min-w-0">
        <h1 className="type-heading text-2xl text-ink">{title}</h1>
        {meta ? <div className="mt-1 text-base text-ink-2">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}

/** Static skeleton (no shimmer) shown while the browser workspace loads. */
export function PageSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6" data-testid="page-skeleton">
      <span className="sr-only">Loading your workspace…</span>
      <div className="h-8 w-48 rounded-xs bg-line/70" />
      <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-6">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid grid-cols-[6.5rem_1fr_6rem] items-center gap-3 sm:grid-cols-[9rem_1fr_8rem]">
            <div className="h-4 rounded-xs bg-sunken" />
            <div className="h-5 rounded-xs bg-sunken" style={{ width: `${90 - i * 12}%` }} />
            <div className="h-4 rounded-xs bg-sunken" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** One sentence that says what goes here, plus one action. No illustrations. */
export function EmptyState({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-md border border-dashed border-line-strong bg-surface p-6 sm:p-8">
      <p className="max-w-[60ch] text-lg text-ink">{message}</p>
      {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}

/** Bordered panel (no shadow). */
export function Panel({
  title,
  actions,
  children,
  className,
  id,
  ...rest
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
  "data-testid"?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={title && id ? `${id}-title` : undefined}
      className={cn("rounded-md border border-line bg-surface", className)}
      data-testid={rest["data-testid"]}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          {title ? (
            <h2 id={id ? `${id}-title` : undefined} className="type-heading text-lg text-ink">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      <div className="px-4 py-4 sm:px-6 sm:py-5">{children}</div>
    </section>
  );
}

export { ButtonLink };
