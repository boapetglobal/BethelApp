-- =============================================================================
-- BETHEL — 0001_init
-- Extensions, schemas, enums and shared trigger helpers.
--
-- Phase 1. Authored but NOT executed in this environment (no Docker/Postgres
-- available). See docs/IMPLEMENTATION_LOG.md for the honesty note.
-- =============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Private helper schema: never exposed through the API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums (stable sets only; admin-editable sets are tables)
-- ---------------------------------------------------------------------------
create type public.content_status as enum ('draft', 'scheduled', 'published', 'archived');
create type public.content_visibility as enum ('public', 'members', 'premium', 'private');
create type public.prayer_status as enum (
  'submitted', 'received', 'assigned', 'follow_up', 'resolved', 'archived'
);
create type public.testimony_status as enum (
  'draft', 'submitted', 'under_review', 'approved', 'published', 'rejected', 'archived'
);
create type public.notif_status as enum ('queued', 'sent', 'delivered', 'failed', 'suppressed');
create type public.notif_channel as enum ('web_push', 'email', 'in_app');
create type public.media_kind as enum ('audio', 'video', 'image', 'document');
create type public.event_reg_status as enum (
  'pending', 'confirmed', 'waitlisted', 'cancelled', 'attended'
);
create type public.reading_plan_state as enum ('active', 'paused', 'completed', 'abandoned');
create type public.payment_status as enum (
  'pending', 'successful', 'failed', 'refunded', 'abandoned'
);
create type public.download_state as enum (
  'queued', 'downloading', 'ready', 'failed', 'expired'
);

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Standard updated_at trigger. Applied to every mutable table.';

-- Revoke default public execution on helper functions; grant explicitly.
revoke all on function public.set_updated_at() from public;
