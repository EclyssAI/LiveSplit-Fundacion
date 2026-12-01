# POSITIONING — LiveSplit (working name)

> Marketing Strategy agent · 2026-11-30 · Built with the `marketing:competitive-brief` framework on the research
> already in `docs/research/` (no new web research). Competitor facts are "as displayed" on 2026-11-30.
> **Claim rule:** only the five differentiators in PROJECT_STATE.md → "Strategic frame" may be claimed as
> differentiators. Table-stakes features (profit, fees, per-show results, exports) may be described, not sold as unique.
> "LiveSplit" is a codename; public copy uses `BRAND_NAME` (see Risks in docs/product/PRODUCT_BRIEF.md).

## 1. Positioning statement
For **US Whatnot card and TCG sellers who sell for consignors**, LiveSplit is the **after-the-show consignor
payout ledger** that turns one Weekly Orders Report into a statement for every consignor — because it uses the fees
already in the file, prints the split rule you agreed on every statement, ties each line to a Whatnot Order ID, and
carries late refunds into the consignor's next balance.

**Category strategy: niche within the category.** We do not try to win "Whatnot profit tracker" (7+ tools, C-§1).
We own "settle up with consignors from the Whatnot report". Profit is shown, but it is the second message.

## 2. Value proposition and commercial promise
- **Value proposition:** One weekly upload → every consignor's statement, balance and payout record, with
  numbers that trace back to the Whatnot file.
- **Commercial promise (what the seller can expect, nothing more):** "Upload your Weekly Orders Report after
  the show and have a statement ready for each consignor — lines tied to Order IDs, your split rule printed, late
  refunds carried forward, totals that tie out to the report when its amount column is present."
- **Not promised:** fee-tier verification, tax numbers, moving money, live-show capture, a consignor portal.

## 3. Positioning map
Axes chosen: **when the tool works** (live during the show ↔ after the show from the file) × **consignment depth**.

| | No consignment | One consignor at a time | Multi-consignor ledger (balances over time) |
|---|---|---|---|
| **Live, during the show** | FlipOS | — | Backstage Pro ($34 founding → $49 regular; extension, card-required trial) |
| **After the show, from the CSV** | BreakCount, Aftershows, SellDeck, whatROI Pro | whatROI free statement tool | **LiveSplit** (open quadrant for sellers who won't run a live tool) |
| **Manual** | Whatnot native, Etsy profit sheets | Etsy consignment trackers | Custom spreadsheets (re-keyed every week) |

## 4. Differentiation by alternative
| Alternative | What they do well (be honest) | Where LiveSplit differs (claimable) | Where they win |
|---|---|---|---|
| **whatROI** (Free 4 shows/mo; Pro $39/mo) | Most complete Whatnot P&L; fee-tier check; free single-consignor statement (C-01, C-03, C-04) | All consignors from one upload, each with a running balance; late refunds reduce the right consignor's balance (diff. 1, 2) | Fee verification, tax pack, lot costs, live extension. **Treat as accuracy benchmark** |
| **BreakCount** ($19.99/mo; Hobby free 30 days) | Breaker P&L, lot spreading, duplicate-safe import (C-05, C-06) | Consignment and refunds are not described by BreakCount; LiveSplit is built around them (diff. 1–3) | Breaks, buyouts, supplier ROI, digest emails |
| **Backstage** (Lite $14→$19 … Pro $34→$49) | Live attribution by "(Name)" in title, contracts with e-signature, free consignor portal (C-07, C-08) | Works after the show from the CSV — no extension, no live tool, no account to try (diff. 5); clawback of late refunds (diff. 2) | Portal, contracts, live capture, labels. If the seller wants all of that, Backstage fits better |
| **Spreadsheets** (free; Etsy $1.50–$47) | Total control, one-time cost (C-41, C-42) | No re-keying: columns auto-detected; every line keeps its Order ID; totals tie out to TRANSACTION_AMOUNT (diff. 3, 4) | Flexibility, no subscription. CSV export keeps the sheet in the loop |
| **Whatnot native** (free) | Source of truth for fees and payouts (P-06) | Whatnot has no consignor concept (P-17, P-22); LiveSplit adds the consignor layer on Whatnot's own file | Everything about the seller's own account; LiveSplit depends on it |

## 5. Five key messages (each mapped to a real, implemented capability)
| # | Message | Capability (prototype) | Differentiator |
|---|---|---|---|
| 1 | **"One report in. Every consignor statement out."** | Consignors, tag auto-assignment (e.g. `[MR]` in the title), batch statements for all consignors | 1 |
| 2 | **"A refund next week comes off the right consignor's balance."** | Late refunds in a later weekly file attach to the original sale; clawback carried forward as a negative balance | 2 |
| 3 | **"Every line has an Order ID. Every statement shows the split."** | Statement lines = Whatnot Order IDs; split rule (% on gross / after fees / after fees & costs) printed | 3 |
| 4 | **"Totals tie out to the report's own amount column, to the cent."** (always add "when the file includes it" in body copy) | Ties out to the file's TRANSACTION_AMOUNT when the columns exist; validation with row-level messages | 4 |
| 5 | **"Try it without an account. Your file stays in your browser."** | Browser processing, no account in the demo, no extension, buyer columns dropped at import | 5 |

Supporting (table stakes, describe plainly): fees read from the file or labelled estimates; refunds, tips,
cancellations; profit marked "incomplete" until costs are entered; per-show results; manual payout recording and
running balance; duplicate import protection; CSV + PDF export.

## 6. Brand personality
**The careful bookkeeper at the card show.** Knows the hobby, talks in numbers, shows the working, never oversells.
Traits: *exact* (cents, Order IDs), *plain-spoken* (seller words, not finance jargon), *fair to both sides*
(seller and consignor see the same rule), *modest* (says what it doesn't do).

## 7. Tone of voice
| Do | Don't |
|---|---|
| Use the seller's words: show, consignor, split, 80/20, after fees, payout, Weekly Orders Report | "Unlock insights", "streamline your workflow", "all-in-one platform", "powerful", "seamless" |
| Say the mechanism: "Order ID on every line", "split printed on the statement" | Superlatives: "the best", "#1", "most accurate", "trusted by sellers" |
| Show a worked example with sample data, labelled as sample | Invent numbers, user counts, testimonials, logos, "as seen on" |
| State limits up front: "doesn't move money", "not tax advice" | Imply a Whatnot partnership, use the Whatnot logo or put "Whatnot" in the product name |
| Use "you" and short sentences | Fear copy ("your consignors are cheating you") or blame of Whatnot |
| Call estimates "estimated" and incomplete profit "incomplete" | Present estimated fees or profit without costs as final |

## 8. Taglines
| Option | Verdict | Reason |
|---|---|---|
| "You made the sales. We'll make sense of the money." | **Reject as hero; keep as optional footer line** | Generic — fits any finance tool; says nothing about consignors, the one place we differ; "we" centres the tool |
| "You sold $5,000 on Whatnot. But how much did you actually make?" | **Keep for content, not hero** | Strong hook for videos/posts (mirrors P-39 titles) but it's the crowded "profit" message whatROI/BreakCount own; $5,000 must be labelled illustrative; "Whatnot" leads the line |
| Refined: "You sold for 6 consignors this week. Who gets what?" | Keep for social/ads tests | Same hook shape, moved onto our wedge; number is clearly illustrative |
| "One report in. Every consignor statement out." | **Recommended hero** | Concrete input → output; names the batch differentiator |
| "Settle up with every consignor from your Whatnot report." | Alternate hero / meta description | States the core job (PROJECT_STATE) in plain words; good for search |
| "You ran the show. Now settle up." | Short tagline / social bio | Community word "show"; implies after-the-show use |

### Recommended landing hero
- **Headline:** One Whatnot report in. Every consignor statement out.
- **Subhead:** Upload your Weekly Orders Report and get a statement for each consignor — every line tied to a Whatnot
  Order ID, your split printed on it, and late refunds taken off the next balance. Runs in your browser. No account to try.
- **CTAs:** `Try the demo` (primary) · `Join the early-access list — no card` (secondary; "founding price" removed until the owner decides its terms)
- **Under the fold, small:** Independent tool, not affiliated with Whatnot, Inc. Not accounting or tax advice. Doesn't move money.

## 9. Objection handling
| Seller says | Answer (honest) |
|---|---|
| "whatROI's consignor statement is free." | It is, and for one consignor it may be enough. It's one consignor per statement, saved in that browser, with no balance over time. LiveSplit does all consignors from one upload and keeps each balance week to week. |
| "Backstage already does consignment." | It does, live during the show, on its Pro plan, with contracts and a consignor portal. If you want those, it's the better fit. LiveSplit works after the show from the CSV you already download — nothing to run while you're live. |
| "My spreadsheet works." | Keep it — export CSV back into it. What LiveSplit removes is re-keying and matching sales to consignors, and it ties totals to the report's own amount column so you can see nothing was missed. |
| "Seller Hub already shows earnings." | For your account, yes. Whatnot has no consignor field, so it can't tell you what each consignor is owed. |
| "Do you need my Whatnot login or an extension?" | No. You upload the CSV yourself. It's processed in your browser and buyer columns are dropped at import. |
| "What if a refund shows up after I paid the consignor?" | It attaches to the original sale and reduces that consignor's balance; if it goes negative, it carries forward. |
| "Are your fees right?" | We use the fees in your file. If a fee column is missing, the estimate is labelled "estimated". We don't verify Whatnot's tier rate. |
| "Does it pay my consignors / do my taxes?" | No. You record the payouts you made; LiveSplit keeps the balance. It's not accounting or tax advice. |
| "What if Whatnot changes the CSV?" | Columns are auto-detected and you can map them by hand; validation shows row-level messages. |
| "$9.99 a month for a weekly report?" | The demo is free with sample data; reserving the founding price needs no card. Decide after you've seen your own statements. |

## 10. Offer structure (hypothesis — see PRICING.md)
- **Free:** demo with sample data, no account. At launch: first weekly file free (statements on screen + one export).
- **Founding plan:** $9.99/mo or $99/yr (matches the interest form), unlimited consignors and imports, cancel anytime.
  Reserve now, no card, no charge; price held for reservers when paid plans open.
- **Guarantee language:** none until there is a real checkout and refund policy. Do not promise one in validation.
