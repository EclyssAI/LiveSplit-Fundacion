/**
 * Brand constants. "LiveSplit" is a WORKING NAME: it collides with the well-known open-source
 * speedrun timer (livesplit.org) — see docs/research/name-check.md. Change it here only.
 */
export const BRAND_NAME = "LiveSplit";
export const BRAND_STATUS = "Pre-launch prototype";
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
