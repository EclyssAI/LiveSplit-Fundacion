/**
 * Brand constants (docs/brand/BRAND_KIT.md). BRAND_NAME is the single source for the product name shown to users;
 * change it here only. Code identifiers, env vars and storage keys keep the old "livesplit" codename on purpose.
 */
import { PRODUCT_NAME } from "@/core/types";

/** Single source of the product name (also used by generated PDFs/CSVs in src/core). */
export const BRAND_NAME = PRODUCT_NAME;
export const BRAND_STATUS = "Pre-launch prototype";
/** One-line descriptor (meta description, footer). */
export const BRAND_DESCRIPTOR = "Weekly consignor statements from your Whatnot Weekly Orders Report.";
/** Short tagline (footer, bios). */
export const BRAND_TAGLINE = "You ran the show. Now settle up with every consignor.";
export const META_TITLE = `${BRAND_NAME}: consignor statements from your Whatnot report`;
/** Logo files in /public/brand (see BRAND_KIT §4 for usage rules). */
export const LOGO = {
  light: "/brand/logo.svg",
  inverse: "/brand/logo-inverse.svg",
  mark: "/brand/mark.svg",
  width: 237,
  height: 48,
} as const;
export const DISCLAIMER =
  "Independent tool. Not affiliated with, endorsed by or sponsored by Whatnot, Inc. Whatnot is a trademark of its owner.";
export const NOT_ADVICE =
  "Numbers are calculated from the data you provide and are not accounting, tax or legal advice. We never move money.";
export const PROPOSED_PRICE = "$9.99";

/** Public demo build (set NEXT_PUBLIC_LIVESPLIT_PUBLIC_DEMO=1 on Vercel): synthetic samples only, no real uploads. */
export const PUBLIC_DEMO = process.env.NEXT_PUBLIC_LIVESPLIT_PUBLIC_DEMO === "1";
/** Early-access collection is CLOSED unless explicitly opened (needs durable storage + owner approval). */
export const INTEREST_OPEN = process.env.NEXT_PUBLIC_LIVESPLIT_INTEREST_OPEN === "1";
export const DEMO_NOTICE =
  "Demo with synthetic data only. Compatibility with real Whatnot files is still being validated, so uploading your own files is turned off here.";
export const EARLY_ACCESS_CTA = "Get early access — $9.99/month";
export const PRICE_NOTE = "Planned price. Pre-launch: nothing is charged now, no card needed.";
/** Honest status of the early-access list, shown wherever EARLY_ACCESS_CTA appears. */
export const EARLY_ACCESS_NOTE = INTEREST_OPEN
  ? "$9.99/month is the planned price. Nothing is charged now."
  : "$9.99/month is the planned price. Nothing is charged, and the early-access list is closed for now.";
/** Shows the "Log in" link to /account. Server-side ACCOUNTS_ENABLED=1 is still required for accounts to work. */
export const ACCOUNTS_LINK = process.env.NEXT_PUBLIC_LIVESPLIT_ACCOUNTS_ENABLED === "1";
