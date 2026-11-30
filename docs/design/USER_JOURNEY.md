# User Journey and Screens

Visual rules: `DESIGN_SYSTEM.md`. Engine terms (`Totals`, `ConsignorResult`, `Issue`) come from `src/core/types.ts`.
Demo data: synthetic weeks W46 and W47 (`fixtures/`), consignors "Marcus R. (sample)" `[MR]` (70/30 after fees) and
"Tasha K. (sample)" `[TK]` (60/40 on sale price), loaded by `src/core/demo.ts`. W47 carries a late refund for a W46 sale.

## 1. Time-to-first-value targets

| Moment | Target | How |
|---|---|---|
| Landing to a working Overview with sample data | **under 10 s, 1 click** | "Try it with sample data" loads the demo workspace with no signup, no modal and no tour |
| Sample Overview to a changed split recalculating | under 30 s | The Consignors nav item is visible and the split presets are one tap away |
| Own CSV dropped to first consignor statement | **under 2 min** | Whatnot headers auto-map; only rows with errors block; tags `[XX]` auto-assign |
| Statement to exported PDF | 2 clicks | "Export statement" then choose PDF or CSV |

## 2. Journey

| # | Stage | Seller's question | Screen | Success signal |
|---|---|---|---|---|
| 1 | Land | "Will this handle my consignors?" | L0 Landing | Sees the hero rail re-split live, clicks "Try it with sample data" |
| 2 | Demo | "Show me, on real-looking data" | A4 Overview (sample) | Reads You kept; opens a consignor |
| 3 | Upload | "Will it read my file?" | A2 Import | Mapping auto-filled, row counts shown |
| 4 | Review | "What's wrong with my data?" | A3 Review | Errors fixed or accepted, warnings understood |
| 5 | Understand | "What did I actually keep?" | A4 Overview, A5 Shows | Split Rail, per-show bars |
| 6 | Split | "What do I owe each consignor?" | A6 Consignors, A7 Detail | Changes a split, sees the balance re-tally |
| 7 | Report | "Can I send this?" | A8 Statement | Label strip, Order IDs, rule printed |
| 8 | Export | "Get it out" | A9 Export | PDF/CSV downloaded, toast confirms |
| 9 | Commit | "Do I want this weekly?" | L5 Pricing / A10 Interest | Founding-price reservation saved |

## 3. Screens

States: **E** = empty, **L** = loading, **X** = error, **S** = success. A persistent demo banner appears on every A-screen
while sample data is loaded: "You're looking at sample data. Upload your own CSV" plus the action "Upload your CSV".

**L0 Landing.** Convinces the seller and starts the demo. See `LANDING_STORYBOARD.md`.

**A1 Demo start** (an instant transition, not its own page). Loads the sample workspace and routes to A4.
- L: an inline "Loading sample shows…" line under 300ms. No spinner page.
- X: "Sample data couldn't load. Reload the page." plus the action "Reload".

**A2 Import (upload + mapping).** Gets the file in and makes the columns understood.
- Elements:
  - Drop zone.
  - A list of import batches (file name, week, rows accepted, rejected, duplicates).
  - Mapping table: our field, the file column (select), sample value from row 1, and a status pill (Auto-matched / Pick
    a column / Not in file).
  - Required fields (Order ID, sale price) are marked. Buyer columns get the note "Not imported. Buyer details stay out
    of your workspace."
- E: a drop zone plus "Where do I find this file?", a disclosure with the Seller Hub path.
- L: row counter in a live region.
- X: wrong type, empty file, or no Order ID column. Each message says how to fix it.
- S: "312 sales, 4 refunds, 1 cancelled. 3 rows need review." plus "Review rows".
- Duplicate file: "This week is already imported. 0 new rows added."

**A3 Review issues.** Resolves the rows that would make the numbers wrong.
- Elements:
  - Filter tabs: Needs fixing (errors), Check (warnings), Info.
  - Table with Row #, Order ID, problem in plain words, and the action.
  - Inline fixes: edit amount, set status, "Count as is".
  - Bulk "Add cost later" for missing item costs.
  - Row-level validation feedback: the bar fades and the pill turns "Fixed".
- E: "Nothing to review. Every row ties out." plus "Go to overview".
- S: when the error count reaches 0, the primary action changes to "See results".
- Errors never block the warnings view.

**A4 Overview.** Answers "what did I keep this week".
- Elements:
  - Period picker (week or range).
  - The You kept figure with its provenance pill.
  - Split Rail.
  - Reconciliation line: "Ties out to your file: $4,212.58 = $4,212.58", or "Off by $3.10 on 2 lines" with a "Show
    lines" action.
  - Per-show bars (top 5).
  - "Owed to consignors" list (name, balance, link).
  - Fee source note: "41 fees from file, 3 estimated."
- E: "Drop a weekly orders CSV to see your results." plus "Try sample data".
- L: rail skeleton rows (static, no shimmer).
- X: "This workspace couldn't be read. Export a backup, then reset." Validation lives in the engine.
- Incomplete profit: a Needs review pill plus "Add costs for 4 items".

**A5 Shows.** Shows the result per show. Per-show bars plus a table (show, date, orders, sold, fees, refunds,
consignors, kept). A row opens that show's Split Rail in a drawer. E: same as A4. Unassigned show rows are grouped
under "Unassigned show".

**A6 Consignors.** One place to see who is owed what.
- Elements:
  - Table: name, tag, split ("70/30 after fees"), items sold, owed, paid, balance.
  - "Add consignor".
  - "Untagged items: 6", which links to the Orders view filtered by owner "You", for assigning.
- E: "No consignors yet. Add one, or tag listings with [TAG] and we'll find them." plus "Add consignor".
- Negative balance: shows "−$18.40 (owes you)" with the Clawback pill.

**A7 Consignor detail.** Change the deal and see the effect at once.
- Header: label strip (name, tag, period, rule, balance).
- Tabs: Statement lines | Payouts | Settings.
- Split control in Settings, also reachable from the "Edit split" button in the strip.
- Changing a preset re-tallies the balance, this consignor's rail slice and each line's share (`motion-tally`). A toast
  confirms "Split changed to 80/20. Balance +$41.60" with Undo. The live region announces the new balance.
- "Record payout" (amount, date, note) updates paid and balance.
- E (no items): "No items tagged [MR] in this period."

**A8 Statement.** A document the seller can send.
- Print-ready at A4/Letter. Shows:
  - Label strip.
  - The split rule in words (from `BASE_LABELS`).
  - Lines (date, show, Order ID, item, sale, fees, refund, split base, consignor share).
  - Late refunds marked "Refund from W47 on order SYN-41017".
  - Totals, payouts, running balance (previous balance, this period, paid, balance carried forward).
  - Footer: "Independent tool. Not affiliated with Whatnot, Inc. Not tax advice."
- Actions: Export statement, Print.

**A9 Export.** Exports are actions, not a page.
- Statement PDF/CSV from A8, "Export all statements" (batch) from A6, ledger CSV from A4.
- L: the button shows "Exporting…".
- S: toast "3 statements exported".
- X: "Export failed: {reason}. Your data is unchanged." plus "Try again".

**A10 Interest CTA.**
- After a first export, or from the nav item "Founding price": an inline panel, not a modal.
- Copy: "Want this every week? Reserve the founding price: $9.99/mo planned. No card required."
- Fields: email (required), "How many consignors do you pay?" (0, 1–3, 4–10, 10+), "Reserve founding price" button.
- S: "Reserved. We'll email {email} when it's ready."
- X: an inline field error.
- Stored locally in the prototype (`.data/*.jsonl`).

**Order trace drawer** (from any Order ID). Every amount for that order with its source column (`COMMISSION_FEE`), the
fee source pill, owner, split math in one line ("$127.00 − $14.57 fees = $112.43 × 70% = $78.70"), and the import batch
and row number.

## 4. Wireframes

App shell, desktop (lg and up):
```
+--------------+-----------------------------------------------------------------+
| LiveSplit    | Week of Nov 9 – 15, 2026  [v]          [Upload CSV] [Export v]  |
|              |-----------------------------------------------------------------|
| Overview   * | You're looking at sample data. Upload your own CSV              |
| Shows        |-----------------------------------------------------------------|
| Consignors   |                                                                 |
| Orders       |   page content (max 1200px, left-aligned)                       |
| Imports      |                                                                 |
| Review (3)   |                                                                 |
|              |                                                                 |
| Founding     |                                                                 |
| price        |                                                                 |
+--------------+-----------------------------------------------------------------+
```

App shell, mobile (390px):
```
+--------------------------------------+
| LiveSplit      Nov 9 – 15  [v]  [^]  |  [^] = upload
| Sample data. Upload your own CSV     |
|--------------------------------------|
|                                      |
|  page content, single column         |
|                                      |
|--------------------------------------|
| Overview  Shows  Consignors  Orders  |  56px tab bar, safe-area padded
+--------------------------------------+
```

Overview (desktop):
```
Overview                                                [Export ledger CSV]
You kept  $482.28   (From file)        Ties out to your file: $4,212.58 = $4,212.58
-------------------------------------------------------------------------------
Sold          ███████████████████████████████████████████████   $1,284.00
Platform fees                                         ▒▒▒▒▒▒▒   −$148.32
Refunds                                            ███           −$41.00
Consignors                  ███████████████████████             −$612.40
You kept      ████████████                                       $482.28
41 fees from file, 3 estimated. 1 late refund applied to SYN-41017.
-------------------------------------------------------------------------------
By show                                           Sold        Kept
Sunday Night Slab Breaks, Nov 9  ██████████░░░░   $812.00     $301.10
Pokemon Tuesday Rips, Nov 11     ████░░░░░░░      $472.00     $181.18
-------------------------------------------------------------------------------
Owed to consignors                    Balance
Marcus R. (sample)   70/30 after fees  $431.90   [Open statement]
Tasha K. (sample)    60/40 sale price  −$18.40 owes you (Clawback)  [Open]
```
On mobile: the You kept figure, then the rail (label 6.5rem), the reconciliation line, then the show list and
consignors as stacked rows.

Consignor statement (A8, desktop and print):
```
+-------------------------------------------------------------------------------+
| Marcus R. (sample)   [MR]                              +-------------------+  |
| Statement for Nov 9 – 15, 2026                         | Balance owed      |  |
| Split 70/30: 70% of each sale after platform fees      |   $431.90         |  |
+-------------------------------------------------------- +-------------------+ -+
Your slice: Sold $822.00 > Fees −$95.10 > Refunds −$40.00 > Marcus $478.03
-------------------------------------------------------------------------------
Date    Show            Order ID   Item                       Sale    Fees   Share
Nov 9   Sunday Night    SYN-41013  1986 Fleer Jordan lot    $60.00  −$6.90  $37.17
Nov 9   Sunday Night    SYN-41017  BGS 9.5 Luka Prizm RC   $210.00 −$22.14 $131.50
Nov 16  Refund (W47)    SYN-41017  Refund on Nov 9 sale    −$40.00        −$28.00
...
-------------------------------------------------------------------------------
Previous balance $0.00   This period $478.03   Paid −$46.13   Balance $431.90
Independent tool. Not affiliated with Whatnot, Inc. Not tax advice.
[Export statement v]  [Print]
```
On mobile: the label strip stacks (balance box full-width under the name), and lines become stacked rows (item and
share on line 1; date, Order ID and pills on line 2; "Details" shows sale, fees and base).
All amounts in wireframes are illustrative. Render only engine output.
