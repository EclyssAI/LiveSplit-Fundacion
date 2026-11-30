# Security & privacy

## Threat model (prototype)
Assets: seller sales data (commercially sensitive, contains buyer names), consignor names, waitlist emails.
Actors: curious visitor, bot spam on forms, malicious CSV (formula/HTML injection), tampered localStorage.

## Controls implemented
| Risk | Control | Where |
|---|---|---|
| Sales data exposure | CSV parsed **in the browser**; never sent to the server; raw text not stored | `src/core/csv.ts`, store |
| Buyer PII | Only mapped columns kept; BUYER_NAME/STATE etc. dropped at import | `normalize.ts` |
| Oversized/hostile files | 5 MB, 20k rows, header checks; PapaParse (no eval) | `csv.ts`, store |
| Tampered/stale saved data | Zod `workspaceSchema` on load; invalid → discarded | `storage.ts` |
| XSS | React escaping only; no `dangerouslySetInnerHTML`; strict CSP (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`) | `next.config.ts` |
| CSV/formula injection in exports | cells starting `= + - @ \t \r` prefixed with `'` (engine numbers exempt) | `export.ts` |
| PDF generation crash | text sanitised to WinAnsi | `export.ts` |
| Form spam / abuse | Zod validation, streamed 4 KB body cap (aborts large bodies), honeypot (fake success, nothing stored), per-IP rate limit, idempotent email | `api/interest`, `server/store.ts` |
| Cross-site posts (CSRF-style spam) | `Content-Type: application/json` required (415) + Origin must match Host (403) | `checkJsonSameOrigin` |
| Duplicate counting via re-mapping | raw-row fingerprint independent of mapping | `normalize.ts` |
| Lost edits across tabs | `storage` event → reload validated workspace | `workspace-store.ts` |
| Event pollution | enum event names, anonymous id regex, 2 KB cap, rate limit | `api/events` |
| Metrics leak | `/api/metrics` 404 in production unless bearer token | `api/metrics` |
| Clickjacking/MIME sniffing | X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy | `next.config.ts` |
| Secrets in repo | none used; `.env*` git-ignored; `.data/` git-ignored | `.gitignore` |
| Whatnot credentials | never requested; no API token collection (Whatnot advises sellers not to share tokens, W-34); no scraping (ToS) | product rule |

## Known limitations (accepted for prototype)
- Rate limiter is in-memory per process (not effective across serverless instances) and keys on the first
  `X-Forwarded-For` value, which a client can spoof when not behind a trusted proxy (audit). On Vercel use the
  platform-provided client IP / a durable limiter (e.g. Upstash) before launch.
- `.data/*.jsonl` is plaintext and ephemeral on serverless → move to Neon before public launch.
- `script-src 'unsafe-inline'` required by Next.js inline bootstrap without nonces; add nonce-based CSP for production.
- localStorage is readable by any script on the origin (mitigated by CSP, no third-party scripts).
- No auth: anyone on the device can see the workspace.

## Production checklist (before charging)
Nonce CSP · auth with magic links · Postgres row isolation by `user_id` (RLS) · Turnstile/CAPTCHA on forms · durable rate limit · privacy policy + terms · data deletion endpoint · `npm audit` in CI · dependency pinning (lockfile committed).
