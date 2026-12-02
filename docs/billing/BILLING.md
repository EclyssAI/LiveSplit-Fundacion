# ShowSplit Pro — billing (Stripe test mode)

Status: **BILLING_TEST_READY — LIVE_PAYMENTS_DISABLED**

One paid plan: **ShowSplit Pro, US$9.99/month** (Stripe Checkout + Stripe Billing + Customer Portal). No Stripe Connect:
ShowSplit charges only its own subscription and never touches sellers' or consignors' money. The public demo stays free,
synthetic-only and login-free. Brazil/PF eligibility, fees and accountant questions: `STRIPE_BR_ELIGIBILITY.md`.

## 1. What's implemented

| Piece | Where |
|---|---|
| Schema (users, sessions, workspaces, subscriptions, stripe_events) | `db/schema.sql` (applied lazily, idempotent) |
| DB access (Neon HTTP in prod, PGlite in tests) | `src/server/db.ts` |
| Accounts: email + password (scrypt), opaque session cookie `ss_session` (HttpOnly, Secure, SameSite=Lax, 30 d, only its SHA-256 is stored) | `src/server/auth.ts`, `/api/auth/{signup,login,logout,me}` |
| Checkout Session (mode `subscription`), Customer Portal, webhook handling, entitlement | `src/server/billing.ts`, `/api/billing/{checkout,portal}`, `/api/stripe/webhook` |
| Pro-only workspace saved to the account (always keyed by the session user, Zod-validated) | `/api/workspace` (GET/PUT) |
| Account page: create account → subscribe → wait for webhook → access workspace → manage subscription | `/account` (`src/components/account/AccountPanel.tsx`) |
| Legal: price, renewal, cancellation, refunds, disputes, account data, cookie | `/terms` §8, `/privacy` |

Security rules enforced in code:
- **Price from the server only** (`STRIPE_PRICE_ID`); the request body of `/api/billing/checkout` is ignored. Entitlement also requires that price.
- **Access only from verified webhooks** (signature checked on the raw body with `STRIPE_WEBHOOK_SECRET`). The `?checkout=success` page only polls `/api/auth/me`.
- **Idempotent**: each `event.id` is stored once (`stripe_events`); duplicates return 200 `duplicate`. If processing fails the id is released so Stripe's retry is processed.
- **Out-of-order safe**: every event re-fetches the subscription from the Stripe API and stores its *current* state (event payloads and `created` order are not trusted).
- **Binding**: the Stripe customer is created by us for the logged-in user; `checkout.session.completed` is linked only when its customer equals the one stored for `client_reference_id`. Other events map customer → user via our table (unknown customers are ignored).
- **Live-key guard**: `sk_live_`/`rk_live_` keys are refused unless `LIVE_PAYMENTS_ENABLED=1`.
- **Isolation**: every query is parameterised and scoped by the session user id; no route accepts a user id from input.
- Same-origin JSON + per-IP rate limits on auth/billing routes.

## 2. Access policy (explicit)

| Situation | Pro access |
|---|---|
| `active` / `trialing`, on the authorised price, before `current_period_end` | Yes |
| Checkout done, webhook not processed yet | No (page waits) |
| First payment declined (`incomplete`) | No |
| Renewal paid (`invoice.paid`) | Yes, period extended |
| Renewal failed (`past_due`/`unpaid`) | **Paused** until Stripe collects (Smart Retries) or the card is updated in the Portal |
| Cancel at period end | Yes until `current_period_end`, then `canceled` → No |
| Full refund (`charge.refunded`, full amount) | No (hold `refunded`) — partial refunds keep access |
| Dispute opened | Paused (hold `dispute`); restored if the dispute is **won** |
| Account data on cancel/refund/dispute | Kept (deleted only on request) |

Refund policy shown in `/terms` (owner may change before go-live): no pro-rata refunds on cancel; full refund for mistaken or duplicate
charges reported within 30 days.

## 3. Environment variables

| Var | Where | Value |
|---|---|---|
| `ACCOUNTS_ENABLED` | server | `1` to open accounts (default off → all account/billing routes return 503) |
| `CHECKOUT_ENABLED` | server | `1` to allow Checkout (default off — **keep off until the go-live gate**) |
| `NEXT_PUBLIC_LIVESPLIT_ACCOUNTS_ENABLED` | build | `1` shows the "Log in" link in the nav |
| `DATABASE_URL` | server, secret | Neon pooled connection string |
| `STRIPE_SECRET_KEY` | server, secret | test: `sk_test_…` (or a restricted `rk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | server, secret | `whsec_…` of the endpoint below |
| `STRIPE_PRICE_ID` | server | test: `price_1UiLTVCt7FlZVwLufyznd0jd` (ShowSplit Pro, 999 USD/month, product `prod_Vjp7cmuEp3LeUy`) |
| `APP_URL` | server | `https://showsplit-demo.vercel.app` (or the final domain) |
| `LIVE_PAYMENTS_ENABLED` | server | only `1` after the go-live gate; otherwise live keys are refused |

Set secrets in Vercel → Project → Settings → Environment Variables (never in the repo or in chat).

## 4. Owner setup (test mode, R$0)

1. **Neon Free**: create a project (region US East), copy the *pooled* connection string into `DATABASE_URL` on Vercel. Tables are created automatically on first request.
2. **Stripe Dashboard (test mode)** → Developers → Webhooks → Add endpoint `https://<app>/api/stripe/webhook` with events:
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
   `invoice.paid`, `invoice.payment_failed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. **Customer Portal** (test mode → Settings → Billing → Customer portal): allow cancel **at end of billing period**, update payment method, view invoices. Turn off plan switching (single plan).
4. **Smart Retries / dunning** (Billing → Revenue recovery): keep retries on; set "if all retries fail" to **cancel the subscription**. Enable failed-payment emails.
5. Set the env vars of §3 with `ACCOUNTS_ENABLED=1` and `CHECKOUT_ENABLED=1` **only on a Preview deployment** for test-card runs (4242 4242 4242 4242 approved; 4000 0000 0000 0002 declined; 4000 0000 0000 0341 attaches but fails on renewal).

## 5. Validation done

- Unit (`tests/unit/billing.test.ts`, 18 tests, PGlite + real Stripe signature algorithm): approved, declined, renewal, renewal failure + recovery,
  cancel at period end, deletion, duplicate webhook, invalid/tampered/missing signature (also via HTTP route), out-of-order events, wrong-customer
  binding attempt, other price, access without subscription, another user's data, invalid workspace payload, server-only price, checkout flag off,
  live-key guard, refund/dispute holds, portal.
- Real Stripe **test mode** (API + test clock, cleaned up afterwards): hosted Checkout Session in subscription mode (999 USD, livemode false),
  Portal session, approved subscription (`pm_card_visa` → active), automatic renewal (2 paid invoices, period extended, invoice
  `parent.subscription_details.subscription` set), renewal failure (`pm_card_chargeCustomerFail` → `past_due`), cancel at period end,
  declined card (`pm_card_chargeDeclined` refused). Confirms the object shapes the code reads (item-level `current_period_end`).
- E2E: billing stays off by default (`/account` closed, checkout/webhook/workspace 503, demo works without login). Existing 119 financial/unit tests unchanged and green.

## 6. Costs

- Fixed: R$0 (Vercel current plan, Neon Free 0.5 GB, Stripe has no monthly fee).
- Per charge (Brazil account, international card): ~3.99% + fixed fee, +2% international card, +0.7% Stripe Billing, + FX conversion to BRL
  ⇒ roughly **US$0.70–0.90 of each US$9.99** (see `STRIPE_BR_ELIGIBILITY.md`). Disputes: fixed dispute fee each. Confirm on stripe.com/br/pricing at activation.
- Hosting: Vercel **Hobby is non-commercial** — a paid plan (Pro, currently on trial) is required before charging.

## 7. Go-live gate (all required; then the owner authorises in writing)

- [ ] Stripe account activated in live mode (PF: CPF, address, BRL bank account in the same CPF); USD pricing and cross-border cards confirmed.
- [ ] Tax treatment and formalisation checked with an accountant (carnê-leão vs MEI/ME, export of services, IOF, US sales-tax nexus).
- [ ] Hosting plan allows commercial use (Vercel Pro paid, not trial/Hobby).
- [ ] Legal pages complete: real contact email/legal name in `LEGAL_CONTACT`, refund policy confirmed.
- [ ] Auth and isolation re-tested on the production database.
- [ ] Compatibility with **real** Whatnot Weekly Orders Reports proven (today the public product accepts synthetic data only).
- [ ] The product delivers everything announced at $9.99 (real-file import enabled for Pro).
- [ ] Owner's explicit written authorisation.

## 8. Commercial activation (after the gate)

1. In Stripe live mode: recreate product + price (999 USD monthly), webhook endpoint, Portal and retry settings (§4).
2. In Vercel Production: `STRIPE_SECRET_KEY` = live (restricted key recommended), `STRIPE_WEBHOOK_SECRET` = live endpoint secret,
   `STRIPE_PRICE_ID` = live price, `LIVE_PAYMENTS_ENABLED=1`, `ACCOUNTS_ENABLED=1`, `CHECKOUT_ENABLED=1`, `NEXT_PUBLIC_LIVESPLIT_ACCOUNTS_ENABLED=1`; redeploy.
3. Make one real US$9.99 purchase with your own international card, confirm access unlocks only after the webhook, then refund it in the Dashboard and confirm access ends.
4. Rollback: set `CHECKOUT_ENABLED=0` (existing subscribers keep access; new sales stop).
