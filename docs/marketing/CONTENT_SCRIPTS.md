# CONTENT SCRIPTS: short video (TikTok · Instagram Reels · YouTube Shorts)

> Content & Acquisition agent · 2026-11-30 · Framework: `marketing:content-creation` (hook → body → CTA).
> Status: **scripts only; nothing recorded or published.** Every frame is a screen recording of the real prototype
> using the SYNTHETIC files in `public/samples/` and the demo workspace from `src/core/demo.ts`
> (consignors "Marcus R. (sample)" 70% after fees, "Tasha K. (sample)" 60% on gross).
> All dollar figures below were computed by `src/core` on those fixtures on 2026-11-30. **Before recording, check every
> label and number against the built UI**; if the UI shows something different, use what the UI shows.

## 0. Rules for every video
- 9:16, 1080×1920, screen capture at 390-px-wide mobile layout or a cropped desktop window. No faces required.
- Permanent corner tag for the whole video: `Sample data`. Never record a real seller's file, name or consignor.
- On-screen text: sentence case, Ink on white panel, max 7 words per card, on screen ≥ 1.5 s. Color only with money
  meaning (green = kept, blue = consignor, red = refund, amber = needs review), per CREATIVE_BRIEF.md.
- Voiceover: the owner's own voice, calm, plain seller words (show, consignor, split, payout, after fees). Captions on.
- End card (2 s, every video): `[BRAND_NAME]` · "Try the demo. No account." · small: "Independent tool, not affiliated
  with Whatnot, Inc. Sample data."
- Caption template: "[hook line]. I'm building this; it's a prototype, sample data on screen. Demo link in bio.
  Independent tool, not affiliated with Whatnot, Inc." Hashtags (3–5): #whatnotseller #consignment #sportscards
  #pokemoncards #cardshop. Link in bio carries `?src=tiktok` / `?src=ig` / `?src=yt`.
- Banned in scripts: testimonials, "sellers love", user counts, "#1/best", "100% accurate", Whatnot logo or UI clips.

## 1. Ten hooks (first 1.5 s; spoken + on-screen)
| # | Hook (spoken) | On-screen text | Pairs with | Angle |
|---|---|---|---|---|
| H1 | "Monday. One Whatnot report. Every consignor waiting to get paid." | "Every consignor. 1 report." | D1 | Batch statements (diff. 1) |
| H2 | "A card got refunded a week after I paid my consignor. Now what?" | "Refunded after payout?" | D3 | Clawback (diff. 2) |
| H3 | "Your Whatnot report has no consignor column. Here's the problem with that." | "No consignor column" | D1 | Problem framing |
| H4 | "Sixty-forty or seventy-five twenty-five? Watch what the payout does." | "60/40 → 75/25" | D2 | Split rule (diff. 3) |
| H5 | "80/20 on gross and 80/20 after fees are not the same payout." | "Gross ≠ after fees" | D2 | Split basis (diff. 3) |
| H6 | "How do you know your consignor numbers didn't miss a row?" | "Did it all tie out?" | D4 | Ties out (diff. 4) |
| H7 | "Your consignor texts: 'did my card sell?' Send them this instead." | "'Did my card sell?'" | D5 | Statement with Order IDs (diff. 3) |
| H8 | "This is what a consignor statement should look like." | "Order ID on every line" | D5 | PDF statement (diff. 3) |
| H9 | "No extension. No account to try. I just dropped the CSV in." | "Just the CSV" | D1 / D4 | Browser-only (diff. 5) |
| H10 | "Still re-typing your Whatnot sales into a sheet every Monday?" | "Re-keying every Monday?" | D1 | Spreadsheet pain |

Do not use "You sold $5,000…" style hooks or consignor counts the sample doesn't show (the sample has two consignors).

## 2. Demo scripts

### D1. Upload the weekly report → every consignor's statement (20 s) · hook H1 or H10 · diff. 1, 5
Setup: start the demo from `/` ("Try the demo"); it loads sample week 46 with two consignors (Marcus already paid
$842.73 by "Zelle (sample)"). Have `synthetic-whatnot-weekly-orders-2026-w47.csv` ready to drag.

| Time | Shot | On-screen text | Voiceover |
|---|---|---|---|
| 0.0–1.5 | Close crop: file icon `...weekly-orders-2026-w47.csv` dragged onto the drop zone (`/app/import`) | "Every consignor. 1 report." | "Monday. One Whatnot report. Every consignor waiting to get paid." |
| 1.5–5.0 | Preview: detected columns; "not stored: BUYER_NAME…" line highlighted | "Buyer columns dropped" | "I drop the weekly CSV in. Buyer columns get dropped." |
| 5.0–9.0 | Tap Confirm → result: 34 accepted · 3 refund/tip rows · 0 duplicates · 0 rejected | "Matched by Order ID" | "Rows are matched by Order ID, and the refund gets matched to its original sale." |
| 9.0–15.0 | `/app/consignors`: Marcus R. (sample) balance $1,209.81 · Tasha K. (sample) $287.40 (blue) | "Every consignor. One upload." | "Every consignor's balance, from that one file." |
| 15.0–18.0 | Tap Marcus → statement opens, lines with SYN-… Order IDs scroll | "Statement ready" | "Tap a name, and the statement's ready." |
| 18.0–20.0 | End card | see §0 | "Try the demo, no account needed." |

### D2. Change a split and watch it recalculate (15 s) · hook H4 (or H5) · diff. 3
Setup: demo with week 47 already imported (after D1). Open `/app/consignors`, Tasha K. (sample) row visible.

| Time | Shot | On-screen text | Voiceover |
|---|---|---|---|
| 0.0–1.5 | Tasha's split editor: 60% · base "Sale price minus refunds" | "60/40 → 75/25" | "Sixty-forty or seventy-five twenty-five? Watch what the payout does." |
| 1.5–4.0 | Owed value $287.40, highlighted blue | "Tasha: 60% on gross" | "Tasha's on sixty percent of gross. She's owed two eighty-seven forty." |
| 4.0–8.0 | Slider/number 60 → 75; owed re-tallies to $359.25; Split Rail consignor bar grows, kept bar shrinks | "$287.40 → $359.25" | "Move it to seventy-five. It recalculates right there, and so does what I keep." |
| 8.0–12.0 | Toggle base control to show the three options (gross / after fees / after fees & costs), return to gross | "Gross or after fees? Pick one." | "And you pick what the split is taken from, so it's written down, not remembered." |
| 12.0–13.5 | Open statement header: rule printed in words | "Rule printed on statement" | "That rule is printed on her statement." |
| 13.5–15.0 | End card | see §0 | "Demo's in my bio." |
Note: change the split back to 60% after recording if you continue with D3–D5 in the same workspace, or reset.

### D3. Late refund clawback (22 s) · hook H2 · diff. 2, 3
Setup: demo state after the week-47 import. Order SYN-41013 "1986 Fleer Michael Jordan reprint lot [MR]" sold for
$64.00 in week 46; Marcus's 70%-after-fees share was $39.28 and he was already paid. Week 47 holds a full refund.

| Time | Shot | On-screen text | Voiceover |
|---|---|---|---|
| 0.0–1.5 | Statement for Marcus R. (sample), header with "Already paid $842.73" | "Refunded after payout?" | "A card got refunded a week after I paid my consignor. Now what?" |
| 1.5–6.0 | Week-46 view (or before-import screenshot): line SYN-41013, $64.00 sale, Marcus share $39.28 | "Week 46: sold, paid out" | "This lot sold in week forty-six. Marcus's share was thirty-nine twenty-eight. I paid him." |
| 6.0–11.0 | Week-47 import result: "refund matched"; cut to the same line SYN-41013 now showing the refund (red) and share $0.00, with the amber note "nothing is left to split… check your agreement" | "Refund lands next week" | "The refund shows up in next week's report. It attaches to the original order." |
| 11.0–17.0 | Balance area: owed $2,052.54 · paid $842.73 · balance due $1,209.81; highlight that the $39.28 is no longer in what he's owed | "−$39.28 off his balance" | "So the thirty-nine twenty-eight comes off his balance automatically." |
| 17.0–20.0 | Scroll the line list: every line shows an Order ID | "Order ID on every line" | "And every line has the Order ID, so he can see why." |
| 20.0–22.0 | End card | see §0 | "Sample data. Demo link in bio." |
Do not say the balance went negative: in this sample it stays positive. Copy may say "if it goes negative, it carries
forward" only as a description of the rule, not as something shown in this video.

### D4. Ties-out badge (14 s) · hook H6 (or H9) · diff. 4, 5
Setup: demo after week-47 import, Overview (`/app`).

| Time | Shot | On-screen text | Voiceover |
|---|---|---|---|
| 0.0–1.5 | Overview KPI strip, fees pill "from file" | "Did it all tie out?" | "How do you know your consignor numbers didn't miss a row?" |
| 1.5–6.0 | Zoom on reconciliation badge "Ties out to your report ✓" | "Ties out ✓" | "It checks its totals against the report's own amount column." |
| 6.0–10.5 | Open the badge detail: 74 lines compared · file $4,678.78 · computed $4,678.78 · difference $0.00 | "$4,678.78 = $4,678.78" | "Seventy-four lines, file and app agree to the cent. If they didn't, it'd say by how much." |
| 10.5–12.0 | Small caption on screen | "When the file has the amount column" | "That works when your file includes that column." |
| 12.0–14.0 | End card | see §0 | "Try it with the sample." |

### D5. PDF statement you can send a consignor (16 s) · hook H8 or H7 · diff. 3
Setup: Marcus R. (sample) statement after week-47 import.

| Time | Shot | On-screen text | Voiceover |
|---|---|---|---|
| 0.0–1.5 | Statement page, Export PDF button | "'Did my card sell?'" | "Your consignor texts, 'did my card sell?' Send this instead." |
| 1.5–4.0 | Tap Export PDF → PDF opens full screen | "One tap. PDF." | "One tap, it's a PDF." |
| 4.0–9.0 | Slow pan of PDF header: "Split rule: 70% of: Sale price minus refunds and platform fees" · Total owed $2,052.54 · Already paid $842.73 · Balance due $1,209.81 | "Split rule printed" | "The split we agreed on is printed right at the top, with what he's owed, what he's been paid, and the balance." |
| 9.0–13.0 | Pan down the lines: Order IDs (SYN-…), item, sale, his share | "Order ID on every line" | "Every line carries the Whatnot Order ID, so you can both trace it." |
| 13.0–14.0 | Small text | "Records payouts. Doesn't move money." | "It keeps the record. You still send the money." |
| 14.0–16.0 | End card | see §0 | "Demo's in my bio." |

## 3. Pinned comment / FAQ reply bank (owner types these by hand)
- "Is this Whatnot's?" → "No. It's an independent tool I'm building, not affiliated with Whatnot, Inc."
- "Do you need my login?" → "No login, no extension. You upload the weekly CSV yourself; it's processed in your browser."
- "How much?" → "Paid plans aren't open yet. Founding price is $9.99/mo or $99/yr if you reserve; no card, nothing charged."
  (Only after the owner decides founding terms, PRICING.md §7.)
- "Is this real data?" → "No, it's synthetic sample data. Never post your consignors' info."
- "Does it do my taxes / pay consignors?" → "No. It isn't tax advice and it doesn't move money; it keeps the balance."
