# Commercial validation plan (asynchronous, no calls)

Goal for this phase: **1–3 Whatnot sellers who sell on consignment** volunteer to validate ShowSplit in writing.
Not a sales target. No payment is taken in this phase.

## 1. Evidence ladder (never mix the levels)
| Level | Definition | Counts as validation? | Where it's recorded |
|---|---|---|---|
| 0. Attention | Views, likes, follows | **No** | POST_LOG.csv |
| 1. Curiosity | Visited, started the demo | No | Vercel Events by `src` |
| 2. Product interest | Went deep (`statement_viewed`, `export_pdf`) or asked a specific product question | Weak signal | Events + reply log |
| 3. Qualified seller | Confirmed in writing that they sell on Whatnot **and** sell for ≥ 1 consignor | Prerequisite | Validation log (below) |
| 4. Stated purchase intent | Qualified seller says "yes" to $9.99/month for this, in writing | Signal, not a sale | Validation log |
| 5. Willing to collaborate | Agrees to answer questions / test later under a written procedure | Strong signal | Validation log |
| 6. Paying customer | Has paid | **Only real proof**; impossible until a checkout exists (not this phase) | — |

## 2. Async path for a volunteer
1. Sees content → tries the demo (sample data).
2. Replies to a post or community thread, or (once open) uses the interest form (`strategy/INTEREST_FORM_SPEC.md`).
3. Owner sends the 1:1 volunteer message (`captions/FOUNDER_AND_VOLUNTEER.md`) **only** to people who offered.
4. Volunteer answers 5 written questions in chat. Owner copies answers (no usernames) into the log.
5. Later and only if both agree: technical validation with one anonymised file under §4.

## 3. Validation log (owner keeps it privately, outside the repo; fields)
`code (V01…) · date · channel src · sells_on_whatnot (Y/N) · consignors (0/1/2–5/6–10/10+) · current method · last dispute
(verbatim) · demo mismatch (verbatim) · $9.99 answer (yes/maybe/no + why) · collaborate (Y/N) · level (0–6)`.
Put only aggregated counts in `reports/` (e.g. "2 qualified sellers, 1 price-yes"), never handles or emails.

## 4. Real files: NOT before a safe, authorised procedure
- Do **not** request, accept or open real Whatnot reports now. No public form ever asks for files.
- Before any file: owner approves the written procedure (adapt `docs/REAL_DATA_ACQUISITION.md` §3–5: anonymise first,
  "I agree" consent, local storage outside the repo and outside cloud sync, deletion within 14 days, never committed).
- If someone sends a file unprompted: don't open it, delete it, tell them, and point them to the procedure once approved.

## 5. Success and stop criteria (end of week 2, Dec 16)
- **Success:** ≥ 1 level-3 seller with a level-4 or level-5 answer.
- **Promising:** level-2 signals from ≥ 3 sources but no level-3 seller yet → keep content, push community posts.
- **Rethink (owner decision):** 0 qualified sellers after 2 weeks of posting across ≥ 3 channels → revisit channel,
  message or ICP (not the product) with the owner.
- What we will **not** claim: "validated", "customers", "users" from views, follows or demo starts.

## 6. Offer boundaries
Allowed: free access to the **demo**; "nothing is charged"; "planned $9.99/month". Not allowed (not approved): lifetime
free plan, discounts, founder pricing, unlimited access, dates for paid launch, any promise of results.
