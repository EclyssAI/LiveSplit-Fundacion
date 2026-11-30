# Data model

## Prototype (implemented)
Single `Workspace` object in the browser (`src/core/types.ts`), persisted to `localStorage["livesplit.workspace.v1"]`, validated by `workspaceSchema` (Zod) on every load. Server keeps only `.data/interest.jsonl` and `.data/events.jsonl` (git-ignored).

```
Workspace
 ├─ imports[]        ImportBatch {id, fileName, importedAt, totalRows, accepted, adjustments, duplicates, rejected, mapping}
 ├─ lines[]          SaleLine {id(fingerprint), importId, sourceRow, orderId, date, show, title, sku, quantity,
 │                             itemPrice, shipping, tax, sellerShipping, fileFees{commission,processing,feeTax,other,total},
 │                             refund, fileCost, status, rawStatus, sourceNet}
 ├─ adjustments[]    Adjustment {id, importId, sourceRow, kind(refund|tip|other), rawType, orderId, date, show, amount}
 ├─ consignors[]     Consignor {id, name, tag, rule{consignorBps, base}}
 ├─ ownerOverrides   lineId → "self" | consignorId
 ├─ costs            lineId → cents
 ├─ expenses[]       Expense {id, label, amount, show}
 ├─ payouts[]        Payout {id, consignorId, amount, date, note}
 └─ settings         {estimateMissingFees, feeModel{commissionBps, processingBps, processingFixedCents, label}}
```
No buyer data is stored. Raw CSV text is never stored.

## Commercial version (planned for Neon Postgres + Drizzle — NOT created)
All money `bigint` cents; all tables carry `user_id` and every query filters by it (row isolation; consider Postgres RLS with `app.user_id` session variable).

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  email citext unique not null,
  created_at timestamptz not null default now(),
  plan text not null default 'trial'          -- trial | active | past_due | canceled
);

create table imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  file_name text not null,
  file_sha256 text not null,                   -- detect same-file re-upload
  mapping jsonb not null,
  total_rows int not null, accepted int not null, adjustments int not null,
  duplicates int not null, rejected int not null,
  created_at timestamptz not null default now(),
  unique (user_id, file_sha256)
);

create table sale_lines (
  id text not null,                            -- engine fingerprint
  user_id uuid not null references users(id) on delete cascade,
  import_id uuid not null references imports(id) on delete cascade,
  order_id text not null, sale_date date, show text, title text not null, sku text,
  quantity int not null default 1,
  item_price bigint not null, shipping bigint not null default 0, tax bigint not null default 0,
  seller_shipping bigint not null default 0,
  fee_commission bigint, fee_processing bigint, fee_tax bigint, fee_other bigint, fee_total bigint,
  refund bigint not null default 0, file_cost bigint, status text not null, source_net bigint,
  primary key (user_id, id)
);
create index on sale_lines (user_id, order_id);
create index on sale_lines (user_id, sale_date);

create table adjustments (
  id text not null, user_id uuid not null references users(id) on delete cascade,
  import_id uuid not null references imports(id) on delete cascade,
  kind text not null check (kind in ('refund','tip','other')), raw_type text,
  order_id text, adj_date date, show text, amount bigint not null,
  primary key (user_id, id)
);

create table consignors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null, tag text not null, email text,          -- email only if user sends statements
  archived_at timestamptz,
  unique (user_id, tag)
);

create table split_rules (                     -- versioned: statements cite the rule in force
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  consignor_id uuid not null references consignors(id) on delete cascade,
  consignor_bps int not null check (consignor_bps between 0 and 10000),
  base text not null check (base in ('gross','after_fees','after_fees_and_costs')),
  effective_from date not null
);

create table line_assignments (                -- owner overrides + costs
  user_id uuid not null references users(id) on delete cascade,
  line_id text not null,
  consignor_id uuid references consignors(id) on delete set null,   -- null = self
  cost bigint check (cost >= 0),
  primary key (user_id, line_id)
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  label text not null, amount bigint not null check (amount > 0), show text, expense_date date
);

create table payouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  consignor_id uuid not null references consignors(id) on delete cascade,
  amount bigint not null check (amount > 0), paid_on date not null, note text
);

create table statements (                      -- immutable snapshot of what was sent
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  consignor_id uuid not null references consignors(id),
  period_start date, period_end date,
  owed bigint not null, paid bigint not null, balance bigint not null,
  payload jsonb not null, created_at timestamptz not null default now()
);

create table audit_log (                       -- adjustment history
  id bigserial primary key,
  user_id uuid not null references users(id) on delete cascade,
  entity text not null, entity_id text not null, action text not null,
  before jsonb, after jsonb, at timestamptz not null default now()
);

create table interest (                        -- landing waitlist (replaces .data/interest.jsonl)
  id bigserial primary key, email citext unique not null,
  seller_type text not null, consigns text not null, plan text not null, source text,
  created_at timestamptz not null default now()
);
```
Retention: delete imports/lines on account deletion (cascade). No raw files stored.
