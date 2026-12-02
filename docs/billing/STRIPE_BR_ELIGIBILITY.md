# Stripe eligibility for a Brazilian individual (PF) selling ShowSplit Pro to US customers

Researched 2026-12-02, official Stripe pages only. This is not legal or tax advice.
Labels: **VERIFIED_FACT** means read on the cited page that day. **UNVERIFIED** means inferred, not stated, or not found.
Setup: PF owner, Stripe Checkout + Billing, US$9.99/month, payouts in BRL to a Brazilian bank, no Connect.

## TL;DR (blocking issue first)
- **Blocker: charging in USD may not work.** Stripe Brazil accounts are restricted for "cross-border payment transactions and foreign exchange (FX) activities". Payments involving "currency conversions, will be declined". The page makes one exception: "Visa and Mastercard international card transactions where the issuer is outside Brazil". (VERIFIED_FACT, [S7])
- The page does not say whether a USD-priced Price on a BR account counts as a declined "currency conversion". **UNVERIFIED. Ask Stripe Support before building.** The safe assumption is to price in **BRL** and accept only US-issued Visa/Mastercard. Amex and Discover from US issuers fall outside the stated exception, so they are probably declined (UNVERIFIED inference).
- A PF can open an account (CPF, Brazilian residence and address, a BRL checking account under the same CPF). Payouts are automatic and daily in BRL. Stripe Tax does not list Brazil as a supported business location.

## 1. Can a PF open and activate an account? What is required?
| Claim | Status | Src |
|---|---|---|
| Entity is "Pessoa Física or Jurídica". A sole proprietorship counts as PF, and the CNPJ is optional for it ("do not add your personal ID in the CNPJ field") | VERIFIED_FACT | S5 |
| The legal representative "must have a CPF and be resident in the country". A business address in Brazil is required | VERIFIED_FACT | S5 |
| Each "Individual" account is tied to a single verified CPF. An inactive, suspended or cancelled CPF can restrict the account | VERIFIED_FACT | S6 |
| The 2026 verification requires an ID document, a selfie holding the photo ID, age 18+, an address in Brazil and a monthly gross income range | VERIFIED_FACT | S6 |
| Overdue information leads to a payout pause about 28 days after the due date and a payment pause at 90 days | VERIFIED_FACT | S6 |
| Bank account: a BRL **checking** account at a Brazilian institution, under the **same CPF**. "A mismatch ... will cause payouts to fail" | VERIFIED_FACT | S8 |
| Charging US customers is possible only within the Visa/Mastercard international-issuer exception, and USD presentment is unclear (see TL;DR) | VERIFIED_FACT (exception) / UNVERIFIED (USD) | S7 |
| Accepted methods for BR accounts include Visa/MC credit, Amex, Elo, Hipercard, Apple/Google Pay and Pix. Pix is noted "Recurring payments not supported" | VERIFIED_FACT | S9 |

## 2. Fees for one US$9.99 card charge from a US card (BR account)
| Component | Value | Status | Src |
|---|---|---|---|
| Domestic card rate | 3.99% + R$0.39 per successful transaction | VERIFIED_FACT (read on pricing page) | S1 |
| Fixed fee, conflicting figure | The Billing pricing page lists card "3,99% + R$ 0,50" | VERIFIED_FACT that the two pages conflict. Confirm in the Dashboard | S2 |
| International card surcharge | "+ 2%", calculated "sobre o valor da transação (após conversão para a moeda local)" | VERIFIED_FACT | S1 |
| Billing | 0.7% of Billing volume ("Exclui faturas avulsas") | VERIFIED_FACT | S1, S2 |
| Currency conversion fee for a BR merchant | **Not stated on the BR pricing page.** The only figure there is Adaptive Pricing, which is paid by the customer: "a partir de 2%" | UNVERIFIED (no number found) | S1, S3 |
| Payout fee | "Stripe doesn't charge you a fee to initiate normal payouts" | VERIFIED_FACT | S4 |
| Dispute | R$55.00 per dispute received | VERIFIED_FACT | S1 |
| Refunds | Original processing and conversion fees are not returned | VERIFIED_FACT | S1 |

**Worked estimate (arithmetic only).** X is the BRL/USD rate on the charge date (not fixed here). c is the unknown conversion fee, if one applies.
- Gross: 9.99·X BRL. Percentage fees: 3.99% + 2% + 0.7% = **6.69%** → 0.6683·X BRL.
- Net ≈ **9.3217·X − 0.39 BRL** (or −0.50 BRL if the R$0.50 fixed fee applies), minus 9.99·X·c if a conversion fee applies.
- In USD terms that is about US$9.32 per charge before the fixed BRL fee and any conversion fee, i.e. about 93.3% of gross. Taxes are not included.
- If the account must price in BRL (see TL;DR), the formula is the same with gross equal to the BRL price, and c = 0 on Stripe's side. The US cardholder's bank may then charge the customer a foreign-transaction fee (S3).

## 3. Payouts in BRL: how and when
- Brazil payouts "are always automatic and daily". Manual payouts are not available. (VERIFIED_FACT, S4)
- Settlement delay for Brazil: "30 calendar days; 5 calendar days for international charges; 2 business days for Boleto and Pix". (VERIFIED_FACT, S4) Check the Dashboard for the account's actual schedule.
- Minimum payout: 0.01 BRL. (VERIFIED_FACT, S4) Payouts go to a BRL account under the same CPF. (VERIFIED_FACT, S5, S8)
- Remittances involving Brazil go "exclusively through authorized channels". (VERIFIED_FACT, S3) Whether IOF applies to card receipts settled in BRL is UNVERIFIED. Ask the accountant.
- Multi-currency (USD) settlement for BR accounts: not confirmed on any page. UNVERIFIED, and unlikely given S7.

## 4. Activation checklist: what the public site must show
VERIFIED_FACT from S10 and S11:
- [ ] Business name, matching what was given to Stripe. Product description: what ShowSplit Pro does, plan contents, US$/R$ price and billing interval.
- [ ] Purchase currency shown explicitly (e.g. "USD" or "BRL", not just "$").
- [ ] Customer-service contact: email, plus phone or chat, not only a contact form.
- [ ] Refund and dispute policy, and a **cancellation policy** for the subscription.
- [ ] Terms of service, privacy policy, legal or export restrictions, and trial or promo terms where they apply.
- [ ] Payment-security statement (PCI, HTTPS). Card logos are optional.
- [ ] Site publicly reachable: no password, no geo-block during review, not "under construction".
- [ ] Optional: business address. Stripe may ask you to verify site ownership.

## 5. Tax and formalisation questions for a Brazilian accountant (all UNVERIFIED, verify with accountant)
- **PF route:** is income received from foreign customers through a Brazilian PSP (Stripe Brasil) declared via **carnê-leão** (monthly IRPF), or as domestic income because the payer of record is Stripe Brasil?
- **Exportação de serviços:** does selling SaaS to US residents qualify for ISS, PIS or COFINS exemptions? That generally requires a CNPJ and invoicing (NFS-e).
- **MEI eligibility:** do SaaS or software-licensing CNAEs fit MEI? If not, is an ME under Simples Nacional (e.g. Anexo III or V) the better route? Stripe would then need a CNPJ ("Legal Entity") account and a bank account under that CNPJ (S8).
- **IOF / câmbio:** does any FX tax apply to these receipts given Stripe's Brazil FX restriction (S7)?
- **US side:** sales-tax nexus for digital or SaaS products sold by a foreign seller. **Stripe Tax:** BR does not appear in Stripe Tax's supported-countries table at all, so a BR-based business apparently cannot use it (VERIFIED_FACT that BR is absent, S12). Do not rely on Stripe Tax.

## 6. Webhook best practices (VERIFIED_FACT, from S13 and S14)
- **Verify signatures** with the official library: raw request body + `Stripe-Signature` header + endpoint `whsec_` secret. Do not parse or modify the body first. The default timestamp tolerance is 5 minutes, and tolerance 0 is not allowed. Only `v1` signatures count.
- **Return 2xx quickly**, before slow logic. Process events through an async queue. Exempt the route from CSRF. HTTPS with TLS 1.2 or later.
- **Idempotency and duplicates:** log processed `event.id`s and skip repeats. Some duplicates arrive as separate Event objects, so also dedupe on `data.object.id` + `event.type`.
- **Ordering is not guaranteed.** Do not use `created` to order events. Re-fetch the subscription, invoice or charge from the API when needed.
- **Retries:** live mode retries for up to 3 days with exponential backoff. Manual resend is possible up to 15 days in the Dashboard or 30 days in the CLI. Subscribe only to the events you need.
- **Subscription events for ShowSplit Pro:** `checkout.session.completed` (Checkout fulfilment), `customer.subscription.created|updated|deleted`, `invoice.paid` (grant or extend access only after confirming the subscription `status=active`), `invoice.payment_failed` (status becomes `past_due`; notify the customer), `invoice.payment_action_required`, `invoice.finalization_failed`, `customer.subscription.trial_will_end`, `charge.refunded`, `charge.dispute.created`, `radar.early_fraud_warning.created`.
- Revoke access on `canceled` or `unpaid`. An `incomplete` subscription must be paid within 23 hours or it becomes `incomplete_expired`.
- **Customer portal (S15):** lets customers update the card, cancel now or at period end, and view or pay invoices. Sessions expire (5 minutes unused, otherwise 1 hour after last activity). It cannot be iframed.

## Sources
| ID | URL | Read? | Date |
|---|---|---|---|
| S1 | https://stripe.com/br/pricing (+ /en-br/pricing) | yes | 2026-12-02 |
| S2 | https://stripe.com/br/billing/pricing | yes | 2026-12-02 |
| S3 | https://docs.stripe.com/currencies ; /payments/currencies/localize-prices ; /payments/currencies/settlement-payouts | yes | 2026-12-02 |
| S4 | https://docs.stripe.com/payouts | yes (full, 2 parts) | 2026-12-02 |
| S5 | https://support.stripe.com/questions/brazil-specific-information-to-open-a-stripe-account | yes (no date on page) | 2026-12-02 |
| S6 | https://support.stripe.com/questions/2026-updates-to-brazil-verification-requirements | yes | 2026-12-02 |
| S7 | https://support.stripe.com/questions/transaction-declined-stripe-brazil-accounts | yes (no date on page) | 2026-12-02 |
| S8 | https://support.stripe.com/questions/supported-bank-accounts-in-brazil | yes | 2026-12-02 |
| S9 | https://support.stripe.com/questions/accepted-payment-methods-in-brazil | yes (table partly ambiguous) | 2026-12-02 |
| S10 | https://docs.stripe.com/get-started/checklist/website | yes | 2026-12-02 |
| S11 | https://support.stripe.com/questions/business-website-for-account-activation-faq | yes | 2026-12-02 |
| S12 | https://docs.stripe.com/tax/supported-countries | yes | 2026-12-02 |
| S13 | https://docs.stripe.com/webhooks | yes | 2026-12-02 |
| S14 | https://docs.stripe.com/billing/subscriptions/webhooks | yes | 2026-12-02 |
| S15 | https://docs.stripe.com/customer-management | yes | 2026-12-02 |
| S16 | https://docs.stripe.com/billing ; https://docs.stripe.com/payments/checkout | yes (overview only) | 2026-12-02 |
| S17 | https://support.stripe.com/questions/understanding-your-currency-conversion-fees | yes (no % given) | 2026-12-02 |
| - | Adaptive Pricing availability for BR accounts | not read (page returned index only) | - |
