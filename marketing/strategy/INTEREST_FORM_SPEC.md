# Interest form spec (identical for option A in-app form and option B external form)

Status: **not live.** Use only after the owner (1) picks option A or B in `GROWTH_READINESS.md`, (2) supplies the
business contact email, (3) approves the updated /privacy text below.

**Title:** ShowSplit early access (pre-launch)
**Intro:** ShowSplit is a pre-launch tool that builds consignor statements from a Whatnot Weekly Orders Report.
Independent tool, not affiliated with Whatnot, Inc. Nothing is charged. We'll only use your email to tell you when early
access opens. Don't upload or paste any financial files here.

| # | Question | Type | Required | Options |
|---|---|---|---|---|
| 1 | Email | Email | Yes | — |
| 2 | Do you sell on Whatnot? | Single choice | Yes | Yes, regularly · Yes, occasionally · Not yet |
| 3 | About how many consignors do you sell for? | Single choice | Yes | None · 1 · 2–5 · 6–10 · More than 10 |
| 4 | Would you pay $9.99/month for this? | Single choice | Yes | Yes · Maybe, it depends · No |
| 5 | Want to help validate it? (optional) | Checkbox | No | "I'm open to answering a few written questions and, later, testing with an anonymized file under a written procedure." |

Hidden/automatic: source (`src` value from the link, e.g. `yt_late_refund_v1`), timestamp.
**Not asked:** name, phone, store name, files, revenue numbers. No "lifetime free", no discount, no promised date.
**Confirmation text:** "Thanks. You're on the early-access list. Nothing is charged. To be removed, email [contact email]."

## /privacy addition (draft, owner to approve)
> **Early-access list.** If you join, we collect your email and your answers to four short questions (whether you sell on
> Whatnot, roughly how many consignors you sell for, whether $9.99/month would work, and whether you'd help validate),
> plus the link you came from. We use them only to contact you about ShowSplit early access and to decide what to
> build. Stored with [Neon (US) | Google Forms | Tally]. Kept until early access opens or you ask us to delete them,
> whichever comes first. To delete: email [contact email]. We never sell or share them.

## How answers are classified (see `strategy/COMMERCIAL_VALIDATION.md`)
Q2 "Not yet" → curiosity. Q2 yes + Q3 ≥ 1 → qualified seller. + Q4 "Yes" → stated purchase intent (not a sale).
+ Q5 checked → collaboration offer. Paying customer = only after real checkout exists (not in this phase).
