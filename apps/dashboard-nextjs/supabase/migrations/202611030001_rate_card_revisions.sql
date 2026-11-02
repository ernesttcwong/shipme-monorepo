-- Published revisions for rate card collections (ADR-0012).
-- Local v1 uses the file-backed memory store; apply this when Supabase is wired.

alter table public.rate_card_collections
  add column if not exists active_revision_id text;

create table if not exists public.rate_card_collection_revisions (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  collection_id text not null,
  revision_id text not null,
  published_at timestamptz not null default now(),
  published_by text,
  supersedes_revision_id text,
  rate_count integer not null default 0,
  unique (tenant_id, revision_id)
);

create index if not exists rate_card_collection_revisions_collection_idx
  on public.rate_card_collection_revisions (tenant_id, collection_id);

create table if not exists public.rate_card_revision_rates (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  collection_id text not null,
  revision_id text not null,
  rate_id text not null,
  pricing_kind text not null check (pricing_kind in ('fixed', 'per_kg', 'markup')),
  weight_from double precision not null,
  weight_till double precision,
  price_amt double precision,
  price_ccy text not null default 'HKD',
  weight_unit text not null default 'KG',
  markup double precision,
  dest_code text not null,
  dest_code_type text not null check (dest_code_type in ('country_alpha_2', 'zone')),
  vendor text,
  vendor_service text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, rate_id),
  check (
    (pricing_kind = 'markup' and markup is not null)
    or (pricing_kind in ('fixed', 'per_kg') and price_amt is not null)
  )
);

create index if not exists rate_card_revision_rates_revision_idx
  on public.rate_card_revision_rates (tenant_id, revision_id);

create table if not exists public.domain_events (
  id text primary key,
  tenant_id text not null,
  type text not null,
  resource_type text not null,
  resource_id text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  idempotency_key text,
  unique (tenant_id, idempotency_key)
);

create index if not exists domain_events_resource_idx
  on public.domain_events (tenant_id, resource_type, resource_id);
