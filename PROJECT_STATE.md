# PROJECT_STATE — LiveSplit (working name)

> Compact shared memory for Claude, Codex and subagents. Update in place; keep < 150 lines.
> Last update: 2026-12-02 (billing mission)

## Current objective (V2, 2026-12-01)
Turn the prototype into a financially reliable base and reach `TECHNICALLY_READY_FOR_REAL_DATA_VALIDATION`.
Commercial launch NOT authorised. Not validated with real sellers or real files.

## V2 decisions (Product Lead)
| # | Decision | Doc |
|---|---|---|
| V1 | Weekly Orders Report = primary source; Ledger (net-only) and Seller API report rejected with reasons; spreadsheet secondary | WHATNOT_DATA_CONTRACT.md |
| V2 | Ledger Transaction ID = row identity; non-USD rows segregated; refunds signed (appeals restore share); shipping refunds/charges seller-level | WHATNOT_DATA_CONTRACT.md |
| V3 | Split rules are append-only versions chosen by ORDER PLACED date; new versions can't start inside closed periods; refunds use the sale's rule | SETTLEMENT_RULES.md |
| V4 | Statements: DRAFT/NEEDS_REVIEW (computed) → CLOSED → PARTIALLY_PAID/PAID (derived from payments); closed snapshots immutable; later changes = one linked correction | SETTLEMENT_RULES.md |
| V5 | Unknown cost ≠ $0; close blocked until resolved; estimated fees require explicit acknowledgement recorded on the statement | SETTLEMENT_RULES.md |
| V6 | Codex: account login exists (`codex login`, device auth) but needs the owner live; recommended to run on owner's computer; frontend by Claude stand-in, no Codex participation claimed | handoffs/CODEX_HANDOFF.md |
| V7 | Brand: ShowSplit recommended (owner decides; not legal clearance; no rebrand applied) | BRAND_SHORTLIST.md |

## Billing (2026-12-02) — status BILLING_TEST_READY — LIVE_PAYMENTS_DISABLED
- ShowSplit Pro US$9.99/mo: Stripe Checkout (hosted) + Billing + Portal, no Connect. Test product `prod_Vjp7cmuEp3LeUy`,
  price `price_1UiLTVCt7FlZVwLufyznd0jd`. Accounts (email+scrypt, session cookie) + Neon (PGlite in tests). Access only from
  verified, idempotent, out-of-order-safe webhooks. Full policy, env vars, owner setup and go-live gate: docs/billing/BILLING.md.
- Flags default OFF in production (`ACCOUNTS_ENABLED`, `CHECKOUT_ENABLED`); live keys refused unless `LIVE_PAYMENTS_ENABLED=1`.
- Tests: 137 unit (18 billing) + 16 e2e green; real Stripe test-mode run with test clock passed (renewal, past_due, cancel, decline).
- Blockers to sell: Neon + webhook not configured by owner; Stripe live activation; accountant; Vercel paid plan; real contact
  in legal pages; real Whatnot file compatibility; owner authorisation.

## Public launch (2026-12-02) — demo PUBLIC at https://showsplit-demo.vercel.app
- Owner activated the Vercel Pro trial and asked for a public demo + brand. Brand: **ShowSplit** (docs/brand/BRAND_KIT.md;
  not legal clearance; showsplit.com is taken). Logo/OG/favicon, /privacy, /terms, trust facts applied.
- Production deploy of 3337029 (project renamed showsplit-demo); Vercel Authentication OFF (public).
  E2E on the public URL: 10 passed, 4 intentionally skipped. Cookie-less Vercel Web Analytics + funnel events on.
- Early-access list still CLOSED (needs Neon approval). Launch pack updated with the real URL and name.

## Launch sprint (2026-12-02) — status DEMO_DEPLOYED_READY_FOR_INSPECTION (owner login only; URL tests passed)
- Deployed `767a1ee` to new Vercel project `livesplit-demo`: READY at livesplit-demo-ki2rvjpdm-awua-d51709b5.vercel.app,
  protected by Vercel Authentication (302 to login). Owner authorised an automation bypass secret (kept out of the repo):
  existing Playwright suite on the URL → 10 passed, 4 intentionally skipped (uploads off / list closed), desktop + mobile;
  no console errors/warnings on 6 routes; /api/metrics 404, /api/interest 503 (closed). Screenshots in
  docs/audit/screenshots/{desktop,mobile}-*.png are from the deployed URL. See docs/DEPLOY.md.
- Scope frozen. Added only a public demo mode (env `NEXT_PUBLIC_LIVESPLIT_PUBLIC_DEMO=1`): synthetic samples only,
  uploads off, compatibility notice; CTAs "Try the live demo" + "Get early access — $9.99/month" (planned, no charge).
- Early-access collection: minimal 5 fields, honeypot/rate limit/same-origin, deletion endpoint, privacy note —
  CLOSED by default (503) until durable storage (Neon) is approved. Nothing is stored on Vercel.
- Verified locally: verify green (119 unit), Playwright 14/14 (normal build) and 10 passed + 4 intentionally skipped
  against a public-demo build. Vercel: API reachable, saved token is `limited` → create/deploy 403. Owner steps in
  docs/DEPLOY.md. No URL exists yet. Cost R$0.
- Marketing: docs/marketing/LAUNCH_PACK.md (3 videos, 5 posts, community post, volunteer message, 7-day calendar,
  no-call distribution, approval checklist). Nothing published.

## V2 outcome (2026-12-01)
- Final audited weighted score ≈ 86.0/100 (target 90 not met). No open Critical/Major financial-integrity findings.
- 119 unit tests, 14/14 Playwright (desktop + mobile), verify green. Cost R$0.
- Status: PARTIAL — TECHNICALLY_READY_FOR_REAL_DATA_VALIDATION not formally reached; next step = 1 real anonymised file.
- Codex still blocked (owner login needed); frontend by Claude stand-in. See docs/FINAL_REPORT_V2.md.

## Previous objective (V1)
Deliver a locally runnable prototype + landing page for a Whatnot-seller profit & consignment
tool. Target status: `PROTOTYPE_READY_FOR_OWNER_REVIEW`. Not production, not commercially validated.

## Approved decisions (owner)
- Product: Whatnot seller profit / fees / consignment payouts. Market US, en-US UI. Solo operator.
- Price hypothesis US$9.99/mo; goal US$1k MRR. No real checkout in this phase.
- Budget R$100 total; no paid tools/APIs/domains without owner approval.
- Infra later: Vercel + Neon. Prototype: local, browser-only processing, no remote DB.

## Decisions taken in this session (Claude, Product Lead)
| # | Decision | Why |
|---|---|---|
| D1 | Single Next.js app at repo root, engine in `src/core` (no monorepo) | One app; core is framework-free and unit-tested in isolation |
| D2 | Integer cents + basis points; seller gets rounding remainder | No float drift; split parts always sum to base |
| D3 | File fees win; estimate only when file has none, labelled "estimated" | Prevents double counting fees |
| D4 | Cancelled = excluded; refunds deducted; profit "incomplete" while own-item costs missing | Don't present unproven profit as final |
| D5 | Only mapped columns are kept; buyer/PII columns dropped at import | Data minimisation |
| D6 | Workspace in localStorage (validated by Zod on load); interest/events to local `.data/*.jsonl` | Zero cost, no remote DB |
| D7 | TypeScript 6.0.3 (TS 7 has no JS API for Next), Playwright 1.63.0 (matches preinstalled Chromium) | Compatibility |
| D8 | Codex unavailable (401, no OpenAI credential) → frontend built by a Claude frontend subagent from `docs/handoffs/CODEX_HANDOFF.md`; handoff kept valid for Codex | Owner asked to record block, not simulate |

## Strategic frame (Product Lead decision after Phase 01 — agents must align)
- **Research verdict:** "Whatnot CSV → profit" is crowded (whatROI $39 Pro + free tier, BreakCount $19.99,
  Aftershows/SellDeck/LiveSellerOS $9–39). Consignment is the under-served wedge: Backstage requires Pro
  ($34→$49), live tagging and a card-required trial; whatROI's free consignor tool = one consignor per
  statement, browser-only. Whatnot has no notion of consignors.
- **Primary ICP (hypothesis):** US Whatnot card/TCG sellers (sports + Pokémon) who sell items for 1–10
  consignors (small card shops, mid-volume sellers). Secondary: breakers; vintage/clothing consigners later.
- **Core job:** "Settle up with every consignor from my Whatnot weekly report — and know what I actually kept."
- **Differentiators to build & claim (only these are implemented):**
  1. All consignor statements from one upload (batch), each with a running balance.
  2. Late refunds (arrive in a later weekly file) attach to the original sale and reduce that consignor's
     balance automatically (clawback shown as negative balance carried forward).
  3. Traceable: every statement line = Whatnot Order ID; split rule (gross / after fees / after fees & costs)
     printed on the statement.
  4. Ties out: totals reconcile to the report's own TRANSACTION_AMOUNT to the cent when columns exist.
  5. No extension, no account to try, file processed in the browser; buyer columns dropped.
- **Working name:** "LiveSplit" conflicts with the well-known open-source speedrun timer (livesplit.org).
  Keep as codename; brand constant `BRAND_NAME` in `src/lib/brand.ts`; recommend owner evaluate "ShowSplit".
- **Disclaimer everywhere relevant:** "Independent tool. Not affiliated with or endorsed by Whatnot, Inc."
  Not accounting/tax advice. Does not move money. No invented testimonials/stats/logos.

## Agents & responsibilities
| Agent | Role | Status |
|---|---|---|
| Claude (main) | Product Lead, architecture, financial engine, contracts, integration, final report | active |
| Research agent: platform | Whatnot fees, exports, ToS, API → whatnot-platform-facts.md | done |
| Research agent: competitors | competitor-matrix.md | done |
| Research agent: customers + name | customer-pain-points.md, name-check.md | done |
| Research synthesis agent | market-intelligence.md, evidence-register.md (128 rows) | done |
| Marketing strategy agent (`marketing:competitive-brief`) | ICP, POSITIONING, PRICING, VALIDATION_PLAN, PRODUCT_BRIEF | done |
| Design director agent (`frontend-design`) | CREATIVE_BRIEF ("Graded"), DESIGN_SYSTEM, USER_JOURNEY, LANDING_STORYBOARD | done |
| Content agent (`marketing:campaign-plan`, `content-creation`) | playbook, scripts, 7-day plan, ad briefs | running |
| Frontend app agent (Codex stand-in) | tokens, layout, UI primitives, /app routes, Playwright e2e | running |
| Landing agent (Codex stand-in) | `/` landing + interest form | running |
| Auditors (separate agents) | Product/design/functional/technical audit with Playwright evidence | pending build |
| Codex | Frontend owner per mission | **BLOCKED** (see below) |

## Skills inventory (relevant)
- `find-skills` installed from vercel-labs/skills (global, ~/.agents/skills) and used for discovery.
- Local: `frontend-design` (anthropics, same as skills.sh #1 for "frontend design"), `marketing:*`,
  `design:*` (ux-copy, accessibility-review, design-critique), `engineering:*` (architecture, testing-strategy, code-review), `dataviz`.
- No extra skills installed (avoid unnecessary installs).

## Environment evidence
Node 22.23.5, npm 10.9.9, pnpm 10.28, Git ok, Playwright 1.63 + Chromium preinstalled. Repo was empty.

## Done
- [x] Workspace + deps (0 vulnerabilities, `npm audit`)
- [x] Financial engine `src/core/*` + unit tests (`tests/unit`, 59 passing) — refund rows, clawbacks, ties-out
- [x] Research (Phase 01), positioning/brief (Phase 02), design direction (Phase 03)
- [x] Architecture docs + API contract + handoff (Phase 05); API routes interest/events/metrics
- [x] Synthetic fixtures modeled on publicly reported Whatnot weekly-report columns

## Blockers
- **Codex**: `npx @openai/codex` v0.172.0 installs, `codex exec` → `401 Unauthorized: Missing bearer` (no OpenAI key/login in this cloud container). Requesting a paid API key needs owner approval. Handoff file is ready for Codex to run later.
- **Real Whatnot CSV**: no authorised real export available; fixtures are SYNTHETIC.
- Paid marketing connectors (Ahrefs, Similarweb, Canva...) need OAuth → not used; no search-volume numbers claimed.

## Audit cycle 1 (2026-11-30)
- Financial audit (independent recomputation): all figures match to the cent; 4 Major fixed (false ties-out, gross-base
  refunds, comma money, unknown cost under after-costs) + 8 minors; 6 minors documented open.
- Product/design audit: Product 66, UI/UX 74, Marketing 72; C1 PDF gaps + C2 demo/landing mismatch fixed in core; UI items sent to app agent.
- Functional/tech audit: Functionality 78, Arch & security 80; dedupe-on-remap, cross-tab, API hardening fixed; demo/real-data mixing → UI.
- Unit tests 59 → 82.

## Audit cycle 2 (final)
- Re-audit scores: Product 74, UI/UX 79, Functionality 86, Arch & security 87, Marketing 80 → weighted ≈ 81.5/100.
- Fixed after scoring (not re-scored): "Not final" caveat for after-costs splits with missing costs, sample/own data
  mixing, mobile import note, unsupported landing claims. 83 unit tests, Playwright 10/10.
- Final status: PARTIAL — PROTOTYPE_WITH_LIMITATIONS (see docs/FINAL_REPORT.md).

## Known research contradictions (flagged by synthesis agent, not resolved)
- pain-points says "no seller API" vs W-29..W-33 document an official Seller API (trust W-).
- P-45 "sellers not responsible for chargebacks" vs W-28 ToS (some cases chargeable).
- Backstage Pro / ConsignCloud prices differ between files (founding price changes Dec 1).

## Next steps
Frontend build → independent audit (product, design, functional, technical) with Playwright evidence → fix loop (max 2) → final report.
