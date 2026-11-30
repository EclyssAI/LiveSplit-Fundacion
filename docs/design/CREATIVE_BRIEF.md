# Creative Brief: LiveSplit (working name)

Owner: Design Director. Date: 2026-11-30. Status: decided, ready for implementation.
Companion files: `DESIGN_SYSTEM.md` (tokens and components), `USER_JOURNEY.md` (screens), `LANDING_STORYBOARD.md` (landing copy).
Brand name in the UI always comes from `BRAND_NAME` (`src/lib/brand.ts`). "LiveSplit" is a codename, so nothing in the
visual identity may depend on the word "Live" or "Split" (no logo puns, no wordmark lockups).

## 1. Subject, audience, job

- **Subject:** money after a Whatnot show. A weekly orders CSV goes in. Out come true profit, the fee breakdown, refunds,
  per-show results, and a statement for every consignor with a running balance.
- **Audience:** US Whatnot sellers of sports cards and Pokémon/TCG who also sell slabs, singles and sealed product for 1–10
  consignors. They settle up on Monday from a laptop, and check on a phone between shows.
- **Primary job:** "Settle up with every consignor from my weekly report, and know what I actually kept."
- **Feel:** premium, precise, fast, trustworthy, simple. At ~$10/mo, "premium" has to come from exactness and restraint,
  not from decoration.

## 2. Material from the seller's world (where the visuals come from)

- **The graded slab label:** a small framed strip, set in crisp type. It holds a name, a set and a cert number on the
  left, and one decisive number (the grade) on the right. Collectors trust it because it is exact, consistent and
  traceable. This is the emotional model for a consignor statement.
- **The weekly orders CSV:** SCREAMING_SNAKE headers (`ORDER_ID`, `COMMISSION_FEE`, `TRANSACTION_AMOUNT`), negative
  giveaway rows, and buyer columns the seller never needed. This is the "before" state in our story.
- **The split:** "70/30", consignor's share first. Sellers argue about gross vs net more than about the percentage.
- **The money path after every show:** sold, minus fees, minus refunds, minus consignors, equals what you kept.

## 3. Three directions

### A. Graded
- **Palette:** Acrylic `#ECEFF3` (canvas), Label `#FFFFFF` (surface), Ink `#172131`, Ink-2 `#4A5568`, Kept `#0A6B4A`,
  Consignor `#2F55C8`, Refund `#B3261E`, Fee slate `#7A8699`.
- **Type:** one family, Archivo Variable, with its width axis doing the work. Expanded (125) and heavy for display and
  statement balances, like a slab label or a jersey number. Normal (100) for UI. Semi-condensed (88) for dense tables on
  small screens. Tabular figures everywhere, and slashed zero for Order IDs.
- **Layout idea:** a left-aligned ledger column. Every amount sits on one shared right edge. Consignor statements open with
  a "label strip": who, period and split rule on the left, the balance in a framed box on the right, the way a grade
  sits on a slab label.
- **Mood:** certified, calm, exact. It reads like a document you could hand to a consignor.
- **Risk:** a cool grey base can read as generic fintech. The slab reference is subtle, and non-card sellers will only
  see "a clean label". This is mitigated by the expressive width axis and by one signature visual (section 6).

### B. Settlement Stub
- **Palette:** Safety paper `#E8EFE6`, Stub `#FBFCF8`, Ink `#1E2A36`, Cheque green `#2F6B4F`, Perforation `#B8C2B5`,
  Stamp red `#A23B2A`.
- **Type:** Fraunces Variable (serif) for headings and big figures, Hanken Grotesk Variable for UI.
- **Layout idea:** a pay stub. Every statement is a tear-off stub with a perforated edge, and the overview is laid out as
  "earnings | deductions" in two columns. Faint guilloche texture only on the landing page.
- **Mood:** official, papery, bookkeeper-on-Main-Street.
- **Risk:** it looks dated and slow, and soft serif numerals blur in dense tables. Perforation and guilloche drift into
  decoration. Paper tint plus a display serif lands in the most common "generated" look (warm paper + serif).

### C. Show Night
- **Palette:** Studio navy `#121A2B`, Panel `#1B2438`, On-air red `#E5483B`, Tally amber `#F2B544`, Text `#E8ECF3`,
  Muted `#9AA5B5`.
- **Type:** Bricolage Grotesque Variable for display, Onest Variable for UI.
- **Layout idea:** a show rundown. Each show is a segment on a vertical run-of-show timeline, with tally counters for sold,
  fees and kept. A red "on air" dot marks the current week.
- **Mood:** energetic. It is the seller's stream night.
- **Risk:** dark plus one hot accent is a stock look. The on-air red collides with the "negative money" colour. It feels
  like a streaming tool, not the place where you settle money. Dark tables are harder to keep AA, and statements must
  print on white anyway.

## 4. Review against generic defaults (what was revised before deciding)

| Default it drifted toward | Where | Revision |
|---|---|---|
| Brand colour on every button | A, first draft had green primary buttons | Actions are Ink. Colour is reserved for money meaning: green only means "kept", blue only means "consignor" |
| SaaS card kit (identical rounded tiles with KPI numbers) | A overview draft: 4 KPI cards | Replaced by the Split Rail: one figure that shows the whole money path. Panels use 1px borders, and there are 3 radii by hierarchy |
| Mono font for data labels | A draft used a mono font for Order IDs | Archivo's own `tnum` and `zero` features. One family only |
| All-caps eyebrows and labels | Table headers, landing section labels | Sentence case everywhere. No eyebrow labels above headings |
| Accent-one-word headline | Landing hero draft | The headline is set whole in expanded Archivo. The demo next to it is the emphasis |
| Fade-up on every landing section | Landing draft | One orchestrated hero sequence. Everything else is static |
| Numbered 01/02/03 markers | Benefits list | Numbers only in "How it works", which is a real sequence |

## 5. Decision: A. Graded

Why it fits the positioning:
- **Trust is the product.** Consignors judge the seller by the statement. A design based on the graded label (exact,
  consistent, traceable) makes "every line is a Whatnot Order ID" and "ties out to the report to the cent" feel native,
  not like claims.
- **Premium at $10 comes from precision, not effects.** Archivo's width axis gives the brand presence (expanded headlines,
  heavy balances) without gradients, glass, illustrations or a second typeface.
- **Colour carries meaning, so the dashboards stay calm.** Five semantic money colours, no decorative colour. This
  directly fixes "cluttered dashboards" and "repetitive components without hierarchy".
- **Light and printable.** Statements go to PDF and paper, so the app and the export share one look.
- **Not a competitor copy.** It is not dark-mode "seller analytics" and not a spreadsheet clone. It is a statement-first,
  label-like ledger.

Against the owner's anti-generic rules: no purple and no gradients anywhere. No glassmorphism. Icons are inline SVG at text size
(16–20px), never decorative. Minimum text size 14px. Motion only answers an action, except the single hero sequence. No
slogans: every line of copy names a real capability.

## 6. The one memorable thing: the Split Rail

A horizontal waterfall that follows one show's (or one week's) money from **Sold** to **You kept**:

```
Sold                 ████████████████████████████████████████  $1,284.00
Platform fees                                         ▒▒▒▒▒▒   −$148.32
Refunds                                            ███          −$41.00
Consignors                     ████████████████████            −$612.40
You kept             ██████████                                $482.28
```

- Each step is a row: label on the left, bar in the middle (floating where the previous step ended), value on the right
  on the shared money edge. The rail reads top to bottom on any screen width, so it needs no rotated axis on mobile.
- It is **live**. When a consignor's split changes (70/30 to 80/20), the consignor bar and the kept bar slide to their new
  widths, and the figures re-tally over 420ms. That is the product's whole promise in one gesture.
- It appears in exactly three places: the landing hero (interactive demo), the top of Overview, and the top of each
  consignor statement (that consignor's slice). Nowhere else, so it stays special.
- Supporting motif, kept quiet: the **label strip** header on consignor statements (section 3A).

## 7. Principles for every screen

1. **The number is the interface.** Big where it decides something (You kept, Balance), tabular and right-aligned
   everywhere else.
2. **Show where every number came from.** Each figure shows its provenance: from file, estimated, or needs review. Any
   line opens to its Order ID.
3. **Colour means money.** Green = kept. Blue = consignor. Red = refund or owed back. Amber = needs review. Grey = fees.
   Nothing else is coloured.
4. **One loud thing per screen.** The Split Rail or the balance, never both at the same size.
5. **Plain seller words.** Show, payout, split, consignor, giveaway, slab. Use Whatnot's own column names only where the
   seller maps them.
6. **Quiet motion that means something.** Re-tally, row validation, drag state, drawer open. Respect reduced motion.
