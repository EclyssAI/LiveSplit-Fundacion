# Landing Storyboard

Route `/`. Tokens: `DESIGN_SYSTEM.md`. `{Brand}` = `BRAND_NAME`. The landing may be more expressive than the app:
expanded Archivo display type, larger rhythm (96px between sections), and one orchestrated hero moment. Everything else
on the page is static.

Copy rules:
- Sentence case. No all-caps eyebrows, no "→" on buttons.
- No testimonials, logos, user counts or invented stats.
- Every claim maps to a shipped capability.
- Figures shown in demos come from the engine run on the synthetic fixtures; the numbers below are placeholders.

Page skeleton (left-aligned at 1200px; single column at 390px):
```
[nav]    {Brand}                         How it works  Pricing  FAQ   [Try it with sample data]
[hero]   Headline + sub + CTAs (5 cols)  |  Live demo panel (7 cols)
[problem]   [reveal]   [benefits]   [how it works 1-4]   [pricing]   [faq]   [final CTA]   [footer]
```

## 1. Hero: the report splits itself

**Copy (left column)**
- H1 (`type-display`, clamp 2.75rem–4.75rem): **Your Whatnot report, split to the cent.**
- Sub (18px, ink-2, max 34ch): Drop in the weekly orders CSV. See what fees took, what got refunded, what each consignor
  is owed, and what you actually kept.
- Primary: **Try it with sample data**. Secondary: **Reserve founding price**.
- Under the buttons (14px, ink-3): No account. No extension. Your file is read in your browser.

**Demo panel (right; below the copy on mobile).** A surface panel with a 1px line border and radius md. It contains real
components, not a video or a screenshot. One sequence of 2.4s total starts when the panel is 50% in view, and runs once:

1. **0–0.6s, the raw file.** A 6-row CSV excerpt in `type-dense` (88% width) with real Whatnot headers: `ORDER_ID`,
   `LISTING_TITLE`, `BUYER_NAME`, `POST_COUPON_PRICE`, `COMMISSION_FEE`, `TRANSACTION_AMOUNT`. Includes a giveaway row
   with `-5.99` and a refund row. Cells are left-aligned, as raw text. The caption below reads
   `synthetic-whatnot-weekly-orders-2026-w46.csv`.
2. **0.6–1.2s, understood.**
   - The `BUYER_NAME` column collapses to zero width, with a strikethrough header and the note "Buyer columns dropped".
   - Number columns snap to right-aligned `tnum`.
   - `[MR]` in two titles becomes a consignor pill, "Marcus R. (sample)".
   - The giveaway row gains the pill "Giveaway: you paid shipping".
3. **1.2–2.4s, split.** The table compresses to a 2-line summary ("6 orders, 1 refund, 2 consignor items"), and the Split
   Rail draws row by row, each bar growing from its start point (`motion-tally` per row, staggered 150ms):
   Sold, Platform fees, Refunds, Consignors, You kept.
4. **Then interactive, indefinitely.** Under the rail sits a compact split control: "Marcus's split: [60/40] [70/30]
   [80/20]" (70/30 selected).
   - Choosing another preset re-tallies the Consignors and You kept bars and their figures (420ms).
   - A one-line diff appears: "You kept −$24.60 at 80/20".
   - A second control toggles the base: "Split on: [Sale price] [After fees]". This shows the gross-vs-net argument
     in one click.

Reduced motion: the panel renders in the final state (rail plus controls), and controls update without animation. No
autoplay loop and no sound. On mobile the CSV excerpt shows 4 rows and 4 columns (`ORDER_ID`, `LISTING_TITLE`,
`BUYER_NAME`, `TRANSACTION_AMOUNT`). The rail and the controls are full width with 44px targets.

## 2. Problem: Whatnot pays you, not your consignors

- H2: **Whatnot pays you. Splitting it is your job.**
- Body: three plain statements, each with its own one-line consequence, set as a two-column definition list (statement
  in ink, consequence in ink-2). They are not cards.
  - **Your payout isn't your profit.** Fees, seller-paid shipping on giveaways, refunds and the cost of the card all
    come out after the sale.
  - **The report doesn't know who owns what.** There's no consignor column, so every show ends with matching items to
    people by hand.
  - **Refunds show up late.** A refund in next week's file can hit a sale you already paid out. Someone has to claw that
    back.
- Visual: none. The hero already showed the mess.

## 3. Product reveal: the statement you can send

- H2: **One upload. A statement for every consignor.**
- Sub: Each statement lists the Whatnot Order ID for every line, prints the split rule in words, and carries the balance
  into next week.
- Visual: a live, non-editable A8 statement for "Marcus R. (sample)", at 100% scale, cropped at the bottom with a fade
  to the canvas colour. That fade is a solid-colour mask, not a decorative gradient. Four leader-line annotations point
  to real parts. They are not numbered, because they are not a sequence:
  - At the label strip: "Who, which week, which rule."
  - At an Order ID: "Every line is a Whatnot Order ID."
  - At the refund line: "Late refund from the next week's file, clawed back automatically."
  - At the balance box: "Running balance, carried forward."
- On mobile, the annotations become a short list under the statement.
- Link: **Open this statement in the demo**.

## 4. Benefits: what it actually does

- H2: **Built for the Monday after the show.**
- Layout: a 2-column list on desktop, 1 column on mobile. Each item is a heading (18px/650) plus one sentence plus a tiny
  inline proof in the product's own components (a pill, an Order ID, a money cell). No icons, no cards.
  - **Every consignor, one upload.** Batch statements from the same weekly file, each with its own running balance.
    Proof: "3 statements exported".
  - **Late refunds handled.** A refund that lands in a later week attaches to the original sale and reduces that
    consignor's balance. Proof: the Clawback pill and `−$28.00`.
  - **Traceable to the order.** Every line shows its Whatnot Order ID and where each amount came from. Proof: the
    `SYN-41017` chip and the From file pill.
  - **Ties out to your report.** When your file has the net amount column, totals match it to the cent, or show you the
    lines that don't. Proof: "Ties out: $4,212.58 = $4,212.58".
  - **Gross or net, your call.** Split on sale price, after platform fees, or after fees and item costs, set per
    consignor. Proof: the "70/30 after fees" text.
  - **Nothing to install, nothing to sign up for to try.** No browser extension, no account. The file is read in your
    browser, and buyer columns are dropped on import. Proof: the "Buyer columns dropped" note.

## 5. How it works (a real sequence, so numbered)

- H2: **From CSV to statements in four steps.**
- 4 columns on desktop, a vertical list on mobile, with numbers in `type-figure-lg`:
  1. **Upload.** Export the weekly orders report from Seller Hub and drop the CSV in. Several weeks at once is fine.
  2. **Understand.** Columns are matched for you. Rows that would make the numbers wrong are flagged, one by one.
  3. **Split.** Tag consignor items with [TAG] in the title, or assign them. Set each consignor's split once.
  4. **Report.** See what you kept per show. Export every consignor statement as PDF or CSV.
- CTA under the steps: **Try it with sample data**.

## 6. Pricing

- H2: **One plan. Founding price for early sellers.**
- A single panel (surface, line border, radius md, max 560px):
  - Plan name: "{Brand}".
  - Price `type-display` at 3rem: **$9.99**, with "/month, planned" in ink-2 at 18px.
  - Included (plain list):
    - Weekly CSV uploads, every week kept.
    - All consignors and statements.
    - Late-refund clawback.
    - PDF and CSV exports.
    - Per-show results.
  - Status line (warning-soft panel inside, with an icon): **Pre-launch prototype.** "Nothing is for sale yet. The demo
    is free to use now."
  - Form: Email (required). "How many consignors do you pay?" (select: None yet / 1–3 / 4–10 / More than 10).
  - Button: **Reserve founding price**. Under it: "No card required. We'll email you once when it's ready."
  - Success: "Reserved. We'll email {email} when {Brand} is ready." Error: "Enter an email like name@example.com."

## 7. FAQ

`<details>` disclosures, 16px. Questions in ink at weight 600. One open at a time is not enforced.

- **Is this made by Whatnot?** No. {Brand} is an independent tool and is not affiliated with or endorsed by Whatnot, Inc.
  It reads the CSV reports you download from Seller Hub.
- **Where does my data go?** In the demo, your file is read and processed in your browser and saved in this browser's
  local storage. Buyer names and addresses are dropped on import. The founding-price form stores only the email and
  answer you submit.
- **Which file do I need?** The weekly orders report CSV from Whatnot Seller Hub. Other spreadsheets work too: you match
  their columns once.
- **What if my file has no fee columns?** Fees are estimated from Whatnot's published rates and marked "Estimated"
  everywhere they appear. Fees in your file always win.
- **Does it pay my consignors?** No. It tells you what each consignor is owed and keeps the balance. You pay them the
  way you already do.
- **What happens when a refund comes after I've paid a consignor?** The refund is matched to the original order. Their
  share of it comes off their balance, which can go negative and carries forward.
- **Is this tax or accounting advice?** No. It's a record of your sales and splits. Talk to a tax professional about
  1099s and deductions.
- **Does it work on my phone?** Yes for reviewing results and statements. Uploading works wherever your browser can pick
  a file.

## 8. Final CTA

- H2 (`type-display`): **Run last week's show through it.**
- Line: Sample data loads in one click. Your own weekly CSV is the next drop.
- Buttons: **Try it with sample data** (primary), **Reserve founding price** (secondary).

## 9. Footer

"{Brand} is a working name for a pre-launch prototype. Independent tool. Not affiliated with or endorsed by Whatnot, Inc.
Not tax or accounting advice. Does not move money." Links: Privacy (data stays in your browser in the demo), Contact.
