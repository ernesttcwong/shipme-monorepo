-- Origins, rate card groups, collections, rows, and assignments. All tenant-scoped.
-- Collections are scoped to an origin. There is no delivery_type.

create table if not exists public.shipping_origins (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  origin_id text not null,
  name text not null,
  country_code text not null,
  postal_code text not null default '',
  city text not null default '',
  state_code text,
  line1 text not null default '',
  line2 text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, origin_id)
);

create unique index if not exists shipping_origins_one_default_idx
  on public.shipping_origins (tenant_id)
  where is_default;

create table if not exists public.rate_card_groups (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  group_id text not null,
  name text not null,
  is_public boolean not null default false,
  is_draft boolean not null default false,
  collection_type text not null default 'freight'
    check (collection_type in ('freight', 'total')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, group_id)
);

create table if not exists public.rate_card_collections (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  collection_id text not null,
  origin_id text not null,
  name text not null,
  vendor text not null,
  vendor_service text not null,
  collection_type text not null default 'freight'
    check (collection_type in ('freight', 'total')),
  package_type text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, collection_id)
);

create index if not exists rate_card_collections_origin_idx
  on public.rate_card_collections (tenant_id, origin_id);

create table if not exists public.rate_card_group_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  group_id text not null,
  collection_id text not null,
  membership text not null default 'owned'
    check (membership in ('owned', 'linked')),
  created_at timestamptz not null default now(),
  unique (tenant_id, group_id, collection_id)
);

create table if not exists public.rate_cards (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  collection_id text not null,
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
  check (
    (pricing_kind = 'markup' and markup is not null)
    or (pricing_kind in ('fixed', 'per_kg') and price_amt is not null)
  )
);

create index if not exists rate_cards_collection_idx
  on public.rate_cards (tenant_id, collection_id);

create table if not exists public.rate_card_group_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  source_type text not null,
  source_id text not null,
  group_id text not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, source_type, source_id, group_id)
);

create table if not exists public.rate_card_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id text not null,
  source_type text not null,
  source_id text not null,
  rate_card_collection_id text not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, source_type, source_id, rate_card_collection_id)
);

create index if not exists rate_card_assignments_source_idx
  on public.rate_card_assignments (tenant_id, source_type, source_id);
