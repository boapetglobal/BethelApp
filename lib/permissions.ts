/**
 * Permission catalogue — mirrors docs/PERMISSIONS.md.
 *
 * Roles are buckets; authorisation always asks about a permission code.
 * `tests/permissions.test.ts` asserts that this catalogue and the seeded SQL
 * migration cannot drift apart.
 */

export const PERMISSIONS = [
  // Content
  "devotional:read",
  "devotional:create",
  "devotional:update",
  "devotional:publish",
  "devotional:schedule",
  "devotional:archive",
  "devotional:delete",
  "devotional:review",
  "bible_plan:read",
  "bible_plan:create",
  "bible_plan:update",
  "bible_plan:publish",
  "bible_content:manage",
  // Media & worship
  "sermon:read",
  "sermon:create",
  "sermon:update",
  "sermon:publish",
  "sermon:delete",
  "sermon:review",
  "media:upload",
  "media:delete",
  "media:manage",
  "hymn:read",
  "hymn:create",
  "hymn:update",
  "hymn:publish",
  "hymn:delete",
  // Prayer
  "prayer_request:create",
  "prayer_request:read_own",
  "prayer_request:read_assigned",
  "prayer_request:read_all",
  "prayer_request:assign",
  "prayer_request:update_status",
  "prayer_request:export",
  // Deliberately granted to nobody. Exists so a test can prove it.
  "prayer_journal:read_any",
  // Testimonies
  "testimony:create",
  "testimony:read_own",
  "testimony:review",
  "testimony:approve",
  "testimony:reject",
  "testimony:publish",
  "testimony:delete",
  // Events & communication
  "event:read",
  "event:create",
  "event:update",
  "event:publish",
  "event:delete",
  "event:export_registrations",
  "announcement:read",
  "announcement:create",
  "announcement:update",
  "announcement:publish",
  "announcement:delete",
  "notification:campaign_create",
  "notification:campaign_send",
  "notification:template_manage",
  "notification:read_logs",
  // Learning
  "course:read",
  "course:create",
  "course:update",
  "course:publish",
  "course:delete",
  "course:review",
  "quiz:manage",
  "progress:read_aggregate",
  // People & system
  "department:manage",
  "department:approve",
  "department:moderate",
  "member:read",
  "member:read_contact",
  "member:update",
  "member:delete",
  "role:read",
  "role:grant",
  "role:revoke",
  "permission:read",
  "permission:assign",
  "settings:read",
  "settings:write",
  "home_blocks:write",
  "media_assets:manage",
  "audit:read",
  "analytics:read",
  "payments:read",
  "payments:refund",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const STAFF_ROLES = [
  "super_admin",
  "church_admin",
  "devotional_editor",
  "media_admin",
  "prayer_team",
  "event_admin",
  "discipleship_admin",
  "content_reviewer",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const MEMBER_ROLE = "member" as const;

export const ROLE_LABELS: Record<StaffRole | typeof MEMBER_ROLE, string> = {
  super_admin: "Super Admin",
  church_admin: "Church Admin",
  devotional_editor: "Devotional Editor",
  media_admin: "Media Admin",
  prayer_team: "Prayer Team",
  event_admin: "Event Admin",
  discipleship_admin: "Discipleship Admin",
  content_reviewer: "Content Reviewer",
  member: "Member",
};

/**
 * Member access is intentionally tiny: public reads plus own records.
 * RLS enforces ownership; these codes only gate UI affordances.
 */
export const MEMBER_PERMISSIONS = [
  "devotional:read",
  "bible_plan:read",
  "sermon:read",
  "hymn:read",
  "prayer_request:create",
  "prayer_request:read_own",
  "testimony:create",
  "testimony:read_own",
  "event:read",
  "announcement:read",
  "course:read",
] as const satisfies readonly Permission[];

export const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  super_admin: PERMISSIONS.filter((permission) => permission !== "prayer_journal:read_any"),

  church_admin: [
    "devotional:read",
    "devotional:create",
    "devotional:update",
    "devotional:publish",
    "devotional:schedule",
    "devotional:archive",
    "devotional:delete",
    "devotional:review",
    "bible_plan:read",
    "bible_plan:create",
    "bible_plan:update",
    "bible_plan:publish",
    "sermon:read",
    "sermon:create",
    "sermon:update",
    "sermon:publish",
    "sermon:delete",
    "sermon:review",
    "media:upload",
    "media:delete",
    "media:manage",
    "hymn:read",
    "hymn:create",
    "hymn:update",
    "hymn:publish",
    "hymn:delete",
    "prayer_request:create",
    "prayer_request:read_own",
    "prayer_request:read_assigned",
    "prayer_request:read_all",
    "prayer_request:assign",
    "prayer_request:update_status",
    "prayer_request:export",
    "testimony:create",
    "testimony:read_own",
    "testimony:review",
    "testimony:approve",
    "testimony:reject",
    "testimony:publish",
    "testimony:delete",
    "event:read",
    "event:create",
    "event:update",
    "event:publish",
    "event:delete",
    "event:export_registrations",
    "announcement:read",
    "announcement:create",
    "announcement:update",
    "announcement:publish",
    "announcement:delete",
    "notification:campaign_create",
    "notification:campaign_send",
    "notification:template_manage",
    "notification:read_logs",
    "course:read",
    "course:create",
    "course:update",
    "course:publish",
    "course:delete",
    "course:review",
    "quiz:manage",
    "progress:read_aggregate",
    "department:manage",
    "department:approve",
    "department:moderate",
    "member:read",
    "member:update",
    "role:read",
    "permission:read",
    "settings:read",
    "settings:write",
    "home_blocks:write",
    "media_assets:manage",
    "audit:read",
    "analytics:read",
    "payments:read",
  ],

  devotional_editor: [
    "devotional:read",
    "devotional:create",
    "devotional:update",
    "devotional:publish",
    "devotional:schedule",
    "devotional:archive",
    "devotional:review",
    "bible_plan:read",
    "media:upload",
    "analytics:read",
  ],

  media_admin: [
    "sermon:read",
    "sermon:create",
    "sermon:update",
    "sermon:publish",
    "sermon:delete",
    "media:upload",
    "media:delete",
    "media:manage",
    "hymn:read",
    "hymn:create",
    "hymn:update",
    "hymn:publish",
    "hymn:delete",
    "media_assets:manage",
    "notification:campaign_create",
    "analytics:read",
  ],

  prayer_team: [
    "devotional:read",
    "prayer_request:read_assigned",
    "prayer_request:assign",
    "prayer_request:update_status",
  ],

  event_admin: [
    "event:read",
    "event:create",
    "event:update",
    "event:publish",
    "event:delete",
    "event:export_registrations",
    "announcement:read",
    "announcement:create",
    "announcement:update",
    "announcement:publish",
    "notification:campaign_create",
    "notification:campaign_send",
    "analytics:read",
  ],

  discipleship_admin: [
    "course:read",
    "course:create",
    "course:update",
    "course:publish",
    "course:delete",
    "quiz:manage",
    "progress:read_aggregate",
    "analytics:read",
    "bible_plan:read",
  ],

  content_reviewer: [
    "devotional:read",
    "devotional:review",
    "sermon:read",
    "sermon:review",
    "hymn:read",
    "testimony:review",
    "testimony:approve",
    "testimony:reject",
    "testimony:publish",
    "course:review",
  ],
};

export function can(role: StaffRole | typeof MEMBER_ROLE, permission: Permission): boolean {
  if (role === MEMBER_ROLE) {
    return (MEMBER_PERMISSIONS as readonly Permission[]).includes(permission);
  }
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Permissions that must never be granted to any role, asserted in tests. */
export const NEVER_GRANTABLE: readonly Permission[] = ["prayer_journal:read_any"];
