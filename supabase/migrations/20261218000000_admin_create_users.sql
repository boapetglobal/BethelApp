-- =============================================================================
-- BETHEL — allow administrators to create user accounts
--
-- Account creation is a permission, not a role check. Super admins and church
-- admins may create member accounts from Admin → Members. Pastors and other
-- staff remain unable to create accounts.
-- =============================================================================

insert into public.permissions (code) values ('member:create')
on conflict (code) do nothing;

-- Grants are additive: earlier migrations used pattern seeds that have already
-- run, so new permissions must be granted explicitly here.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code = 'member:create'
where r.code in ('super_admin', 'church_admin')
on conflict (role_id, permission_id) do nothing;
