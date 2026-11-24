-- =============================================================================
-- BETHEL — 0018_donations
-- Voluntary giving (ADR-025). No entitlement: nothing here changes access.
-- Writes are server-side only (service role); no client policies exist.
-- =============================================================================

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  amount_kobo bigint not null check (amount_kobo >= 50000),
  currency text not null default 'NGN',
  purpose text not null default 'offering' check (purpose in ('offering', 'tithe', 'building', 'missions', 'welfare')),
  donor_name text,
  donor_email text,
  status text not null default 'pending' check (status in ('pending', 'success', 'failed', 'abandoned')),
  paid_at timestamptz,
  channel text,
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger donations_set_updated_at
  before update on public.donations
  for each row execute function public.set_updated_at();

create index donations_status_idx on public.donations (status, created_at desc);

alter table public.donations enable row level security;
alter table public.donations force row level security;

-- Deliberately no policies: only the service role (server) may touch this table.
grant all on public.donations to service_role;
