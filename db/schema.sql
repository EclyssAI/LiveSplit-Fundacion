-- ShowSplit accounts & billing (Neon Postgres). Idempotent: safe to run more than once.
-- Every user-owned row is keyed by user_id; all queries filter by the authenticated session's user_id.
create table if not exists users (
  id uuid primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,              -- sha256 of the random cookie token (raw token never stored)
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);
create table if not exists workspaces (
  user_id uuid primary key references users(id) on delete cascade,
  data jsonb not null,                       -- validated with workspaceSchema before saving
  updated_at timestamptz not null default now()
);
create table if not exists subscriptions (
  user_id uuid primary key references users(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'none',       -- Stripe subscription status, or 'none'
  price_id text,
  current_period_end timestamptz,            -- access period end reported by Stripe
  cancel_at_period_end boolean not null default false,
  access_hold text,                          -- 'dispute' | 'refunded' | null (policy holds, see BILLING.md)
  updated_at timestamptz not null default now()
);
create table if not exists stripe_events (
  id text primary key,                       -- Stripe event id: idempotency
  type text not null,
  object_key text,                           -- data.object.id + type: second-level dedupe
  processed_at timestamptz not null default now()
);
create index if not exists stripe_events_object_idx on stripe_events(object_key);
