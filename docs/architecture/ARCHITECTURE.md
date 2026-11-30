# Architecture — LiveSplit prototype

Owner: Claude (architecture, financial domain, contracts). Status: prototype, local only.

## Shape
One Next.js 16 (App Router) app at the repo root. No monorepo, no microservices.

```
src/
  core/            Framework-free financial engine (pure TS, unit-tested). The ONLY place money is computed.
    money.ts         integer cents, basis points, parsing/formatting, rounding
    types.ts         shared domain + output types (single source of truth for UI ↔ engine)
    csv.ts           PapaParse wrapper, size/row limits, readable errors
    mapping.ts       column aliases (priority-ordered), auto-detect, mapping validation
    normalize.ts     rows → SaleLine[] + Adjustment[] + issues; fingerprints for duplicate detection
    engine.ts        computeLedger(): fees, refunds, clawbacks, splits, profit, per-show, reconciliation
    workspace.ts     pure state transitions (import, consignors, owners, costs, expenses, payouts, settings)
    export.ts        CSV (formula-injection safe) + PDF statement (pdf-lib)
    schema.ts        Zod schema for persisted workspace
    demo.ts          builds the demo workspace from the synthetic fixture
  contracts/api.ts Zod schemas + types for HTTP routes (shared by server and UI)
  server/store.ts  prototype persistence (append-only JSONL in ./.data), rate limiter
  app/api/*        interest (waitlist), events (funnel), metrics (local only)
  lib/
    workspace-store.ts  external store + useWorkspace() hook; persistence; analytics hooks
    storage.ts          localStorage load/save with Zod validation
    analytics.ts        anonymous event beacon
    brand.ts            brand name (working name), disclaimers, proposed price
  app/, components/  UI (frontend owner) — consumes useWorkspace(), actions, and src/core exports only
fixtures/          SYNTHETIC CSVs (also copied to public/samples for the demo)
tests/unit         Vitest (engine, import, exports, demo story)
tests/e2e          Playwright journey (frontend + audit)
```

## Key decisions
| Decision | Rationale | Trade-off |
|---|---|---|
| Browser-side processing; file never uploaded | privacy, zero server cost, instant results, honest "your file stays in your browser" claim | no cross-device sync in prototype |
| localStorage workspace (Zod-validated on load) | zero infra; survives reload | ~5 MB browser quota; single device |
| Integer cents + basis points | exact arithmetic, deterministic rounding | must convert at boundaries |
| Engine independent of React | testable, reusable on server later (Neon import jobs) | UI must not "help" with math |
| Interest/events in local JSONL | measure intent without paid analytics | ephemeral on serverless; swap for Neon before public deploy |
| No chart library; SVG by hand | fewer deps, smaller bundle, exact styling | more UI code |
| pdf-lib client-side PDF | no server rendering, no headless browser | standard fonts → WinAnsi only (text sanitised) |

## Dependencies (runtime)
`next 16.4.6`, `react/react-dom 19.3.1`, `zod 4.6.7`, `papaparse 5.7.1`, `pdf-lib 1.17.1`.
Dev: TypeScript 6.0.3 (TS 7 lacks the JS API Next uses), Tailwind 4.3.5, ESLint 9 + eslint-config-next, Vitest 5, Playwright 1.63 (matches preinstalled Chromium).
Not installed on purpose: Drizzle/Neon driver (no DB in prototype), chart libs, UI kits, auth.

## Path to commercial MVP (not built)
1. Auth (email magic link, e.g. Auth.js) → `users`.
2. Neon Postgres + Drizzle per `DATA_MODEL.md`; engine runs unchanged on server for history; keep raw files out of DB (store normalized lines only).
3. Stripe Checkout + customer portal (owner approval required).
4. Move `/api/interest` and `/api/events` to Neon; add Turnstile on forms.
5. Vercel Pro (Hobby plan is non-commercial per Vercel terms) before charging.

## Cost model (estimates, not quotes)
Prototype: $0 (all local, free OSS). Production at 100 users: Vercel Pro ~$20/mo, Neon free tier likely sufficient early (0.5 GB), email ~$0–20/mo, Stripe 2.9%+30¢ per charge (~$0.59 on $9.99). Per-user marginal compute ≈ $0 because parsing runs in the browser. Verify current vendor pricing before purchase.
