-- =============================================================================
-- BETHEL — church-office phone verification codes
--
-- Fallback for voice OTP delivery failures: staff with `member:update` issue a
-- short-lived single-use code after confirming the member's identity in person;
-- the member enters it under Profile → Verify phone.
-- =============================================================================

create table public.phone_office_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  phone text not null,
  code_hash text not null,
  attempts integer not null default 0 check (attempts >= 0),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index phone_office_verifications_user_idx
  on public.phone_office_verifications (user_id, created_at desc);

alter table public.phone_office_verifications enable row level security;
alter table public.phone_office_verifications force row level security;

-- Deliberately no client policies: only the service role (server actions) reads
-- or writes these rows. Codes are stored only as an HMAC hash.
