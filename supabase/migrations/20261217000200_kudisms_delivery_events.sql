-- =============================================================================
-- BETHEL — KudiSMS delivery webhook events
--
-- KudiSMS posts final delivery status for voice/SMS messages to the registered
-- callback URL. This table is a staff/service-role-only diagnostics log; there
-- are deliberately no client RLS policies.
-- =============================================================================

create table public.kudisms_delivery_events (
  id uuid primary key default gen_random_uuid(),
  event_type text,
  status text,
  code text,
  api_reference text,
  verification_id text,
  recipient text,
  network text,
  description text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index kudisms_delivery_events_reference_idx
  on public.kudisms_delivery_events (api_reference, created_at desc);

create index kudisms_delivery_events_created_idx
  on public.kudisms_delivery_events (created_at desc);

alter table public.kudisms_delivery_events enable row level security;
alter table public.kudisms_delivery_events force row level security;
