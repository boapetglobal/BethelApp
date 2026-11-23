-- =============================================================================
-- BETHEL — 0004_grants
--
-- Row Level Security decides *which rows* a role may see; it does not grant
-- table privileges. Tables created by direct SQL do not automatically inherit
-- the grants Supabase normally sets up, which surfaced as
--   permission denied for table devotionals (SQLSTATE 42501)
-- for the `anon` role while every RLS policy was correct.
--
-- Explicit beats implicit: this file states the privilege model in one place.
--   anon          → SELECT only (RLS narrows to published public rows)
--   authenticated → SELECT/INSERT/UPDATE/DELETE (RLS narrows per row)
--   service_role  → ALL (server-side jobs; bypasses RLS by design)
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

grant all on all sequences in schema public to authenticated, service_role;

-- Future tables created in this schema (by migrations) get the same treatment.
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to authenticated, service_role;

-- Functions: RLS helper and audit writer are called by signed-in users.
grant execute on all functions in schema public to authenticated, service_role;

-- `private.has_permission` is already granted to authenticated in 0002; anon
-- must never be able to call it, and it is not included above by accident.
