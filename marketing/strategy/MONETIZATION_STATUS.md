# PAYMENT & MONETIZATION FOUNDATION — status read 2026-12-02 ~22:10 UTC

Sources: Stripe API (read-only, test key injected by the environment), Vercel API (read-only), live site probes, and the
transcript of the session "LiveSplit Micro-SaaS positioning" (it is building this foundation right now, in its own
clone; **nothing from it is pushed or deployed yet**). This session changed nothing in Stripe, Neon or Vercel.

| Item | Status | Evidence |
|---|---|---|
| Stripe | **Test mode only.** Product "ShowSplit Pro", price `price_1UiLTV…` = US$9.99/month, `livemode: false`, active | `GET /v1/prices/…` |
| Stripe account | **Not activated:** country BR, `charges_enabled: false`, `payouts_enabled: false`, `details_submitted: false`, default currency BRL | `GET /v1/account` |
| Stripe eligibility risk | The other session's study (`docs/billing/STRIPE_BR_ELIGIBILITY.md`, not pushed) flags that Stripe Brazil restricts cross-border/FX payments, so charging US customers in USD from a Brazilian individual account **may be declined**. Owner/legal decision needed before any live charge | Transcript |
| Neon | **Not provisioned.** No Vercel storage store, no integration, no `DATABASE_URL` on the project. Code for a Neon HTTP driver + schema is being written in the other session | Vercel API `/v1/storage/stores` → [], integrations → [] |
| Authentication | **In progress, not deployed** (scrypt passwords, hashed session tokens, HttpOnly/Secure cookies, rate limits) | Transcript (`src/server/auth.ts` created 21:54 UTC) |
| Checkout (test) | **Not done.** 0 Checkout Sessions exist in test mode; `src/server/billing.ts` being written | `GET /v1/checkout/sessions` → 0 |
| Webhooks | **None.** 0 webhook endpoints | `GET /v1/webhook_endpoints` → 0 |
| Early-access list | **Closed.** `/api/interest` → 503; landing says "closed for now" | Live probe |
| Legal contact | **Missing** on /privacy and /terms ("will be published…") | Live probe |
| Hosting | Vercel Pro **trial until 2026-12-16 11:50 UTC** (commercial use OK until then); production = `b89b262` | Vercel API |
| Real payments | **Disabled** (no live mode, account not activated, no checkout on the site) — keep it so | — |

## What blocks the first potential subscriber
A visitor from a post today can try the demo but **cannot leave their interest**. Fastest fixes, in order:
1. **Owner sends the business contact email** → published on /privacy and /terms, and used as the interim
   "email us to join early access" path (works with zero infrastructure).
2. **Open the 5-field list** (`strategy/INTEREST_FORM_SPEC.md`): either Neon Free (needs owner approval to connect it in
   Vercel → Storage; the other session already writes the Neon layer) or a free external form.
Coordination note: the payment session is editing `src/` in the same repository. To avoid conflicting deploys, one
session should own the site change (recommended: the payment session, since it owns Neon/auth).
