import { cache } from "react";
import { redirect } from "next/navigation";

import {
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  STAFF_ROLES,
  type StaffRole,
  type Permission,
  can,
} from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/utils";

export type SessionUser = {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  emailVerified: boolean;
};

/**
 * Resolved once per request (React cache) so layouts, pages and actions in the
 * same render share a single auth lookup.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const metadataName = (user.user_metadata?.display_name as string | undefined) ?? null;

  return {
    id: user.id,
    email: user.email ?? null,
    displayName: profile?.display_name ?? metadataName ?? user.email?.split("@")[0] ?? "Friend",
    avatarUrl: profile?.avatar_url ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
  };
});

export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNextPath(nextPath))}`);
  }
  return user;
}

export type AdminAccess =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "forbidden"; roles: StaffRole[] }
  | { status: "error"; message: string }
  | { status: "ok"; user: SessionUser; roles: StaffRole[]; permissions: Set<Permission> };

/**
 * Admin access requires BOTH an `admin_users` row and at least one staff role.
 * Two records must agree — a single flag is too easy to leave switched on.
 */
export async function getAdminAccess(): Promise<AdminAccess> {
  const supabase = await createClient();
  if (!supabase) return { status: "unconfigured" };

  const user = await getCurrentUser();
  if (!user) return { status: "unauthenticated" };

  // `admin_users` and `user_roles` both reference profiles; there is no direct
  // foreign key between them, so PostgREST cannot embed one in the other.
  // Query them separately.
  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (adminError) {
    return { status: "error", message: adminError.message };
  }

  if (!admin || admin.is_active !== true) {
    return { status: "forbidden", roles: [] };
  }

  // No relationship inference at all: resolve role ids, then role codes.
  const { data: links, error: linkError } = await supabase
    .from("user_roles")
    .select("role_id")
    .eq("user_id", user.id);

  if (linkError) return { status: "error", message: linkError.message };

  const roleIds = (links ?? []).map((row) => String(row.role_id));
  if (roleIds.length === 0) return { status: "forbidden", roles: [] };

  const { data: roleRows, error: roleError } = await supabase
    .from("roles")
    .select("code")
    .in("id", roleIds);

  if (roleError) return { status: "error", message: roleError.message };

  const roles = (roleRows ?? [])
    .map((row) => String(row.code))
    .filter((code): code is StaffRole => (STAFF_ROLES as readonly string[]).includes(code));

  if (roles.length === 0) return { status: "forbidden", roles: [] };

  const permissions = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) permissions.add(permission);
  }

  return { status: "ok", user, roles, permissions };
}

export function roleLabel(role: StaffRole) {
  return ROLE_LABELS[role];
}

export function hasPermission(
  access: AdminAccess,
  permission: Permission,
): boolean {
  return access.status === "ok" && access.permissions.has(permission);
}

export { can };
