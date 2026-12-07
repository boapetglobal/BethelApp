-- =============================================================================
-- BETHEL — pastoral appointment requests
--
-- Members request a time with the pastor; pastor/church_admin confirms or
-- reschedules. Super admin is intentionally excluded from appointment access.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------
insert into public.permissions (code) values
  ('appointment:create'),
  ('appointment:read_own'),
  ('appointment:read'),
  ('appointment:update'),
  ('appointment:manage')
on conflict (code) do nothing;

-- Role: pastor (pastoral care + appointments)
insert into public.roles (code, name, description) values
  ('pastor', 'Pastor', 'Pastoral care, prayer oversight and appointment management.')
on conflict (code) do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code in (
  'appointment:create', 'appointment:read_own', 'appointment:read',
  'appointment:update', 'appointment:manage',
  'member:read',
  'prayer_request:read_assigned', 'prayer_request:read_all', 'prayer_request:update_status',
  'testimony:review', 'testimony:read_own',
  'devotional:read', 'sermon:read', 'hymn:read', 'event:read', 'announcement:read'
)
where r.code = 'pastor'
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
join public.permissions p on p.code like 'appointment:%'
where r.code = 'church_admin'
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.appointment_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  duration_minutes integer not null default 30 check (duration_minutes between 10 and 180),
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger appointment_types_set_updated_at
  before update on public.appointment_types
  for each row execute function public.set_updated_at();

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type_id uuid references public.appointment_types (id) on delete set null,
  preferred_at timestamptz not null,
  confirmed_at timestamptz,
  duration_minutes integer not null default 30 check (duration_minutes between 10 and 180),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'declined', 'cancelled', 'completed')),
  member_note text check (member_note is null or char_length(member_note) <= 2000),
  staff_note text check (staff_note is null or char_length(staff_note) <= 2000),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  handled_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

create index appointments_user_idx on public.appointments (user_id, created_at desc);
create index appointments_status_idx on public.appointments (status, preferred_at);
create index appointments_preferred_idx on public.appointments (preferred_at);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.appointment_types enable row level security;
alter table public.appointment_types force row level security;
alter table public.appointments enable row level security;
alter table public.appointments force row level security;

-- Types: readable by anyone (booking form is public); managed by staff.
create policy appointment_types_read on public.appointment_types
  for select to anon, authenticated
  using (is_active = true or private.has_permission('appointment:manage') or private.has_permission('appointment:read'));

create policy appointment_types_staff_insert on public.appointment_types
  for insert to authenticated
  with check (private.has_permission('appointment:manage'));

create policy appointment_types_staff_update on public.appointment_types
  for update to authenticated
  using (private.has_permission('appointment:manage'))
  with check (private.has_permission('appointment:manage'));

create policy appointment_types_staff_delete on public.appointment_types
  for delete to authenticated
  using (private.has_permission('appointment:manage'));

-- Appointments: member owns their rows; pastoral staff manage all.
create policy appointments_select_own on public.appointments
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_permission('appointment:read')
    or private.has_permission('appointment:manage')
  );

create policy appointments_insert_own on public.appointments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and confirmed_at is null
    and handled_by is null
    and reviewed_at is null
    and staff_note is null
  );

create policy appointments_update_own_cancel on public.appointments
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and status = 'cancelled'
  );

create policy appointments_staff_update on public.appointments
  for update to authenticated
  using (private.has_permission('appointment:update') or private.has_permission('appointment:manage'))
  with check (private.has_permission('appointment:update') or private.has_permission('appointment:manage'));

create policy appointments_staff_delete on public.appointments
  for delete to authenticated
  using (private.has_permission('appointment:manage'));

-- ---------------------------------------------------------------------------
-- Seed appointment types
-- ---------------------------------------------------------------------------
insert into public.appointment_types (slug, name, description, duration_minutes, sort_order) values
  ('counselling', 'Counselling', 'A private conversation for guidance and support.', 45, 10),
  ('prayer', 'Prayer', 'Personal prayer with the pastor.', 30, 20),
  ('general', 'General', 'Any other pastoral conversation.', 30, 30)
on conflict (slug) do nothing;


