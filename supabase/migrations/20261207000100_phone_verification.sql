-- =============================================================================
-- BETHEL — phone verification via KudiSMS voice OTP
-- =============================================================================

alter table public.profiles
  add column if not exists phone_verified boolean not null default false,
  add column if not exists phone_verified_at timestamptz,
  add column if not exists phone_verification_id text,
  add column if not exists phone_otp_sent_at timestamptz;

comment on column public.profiles.phone_verified is 'True once the current phone number has been verified via voice OTP.';
comment on column public.profiles.phone_verification_id is 'Pending KudiSMS verification id for the current phone number; cleared after use.';

-- Existing rows: keep phone_verified false (no proof). No backfill.