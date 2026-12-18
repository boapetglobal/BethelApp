import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  MEMBER_PERMISSIONS,
  MEMBER_ROLE,
  NEVER_GRANTABLE,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  STAFF_ROLES,
  can,
} from "@/lib/permissions";

const migration = [
  "../supabase/migrations/20261123000200_identity_permissions.sql",
  "../supabase/migrations/20261203000100_departments.sql",
  "../supabase/migrations/20261203001100_appointments.sql",
  "../supabase/migrations/20261218000000_admin_create_users.sql",
]
  .map((path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8"))
  .join("\n");

describe("permission catalogue", () => {
  it("uses the documented resource:action format", () => {
    for (const code of PERMISSIONS) {
      expect(code).toMatch(/^[a-z_]+:[a-z_]+$/);
    }
  });

  it("has no duplicates", () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length);
  });

  it("is mirrored exactly by the SQL seed", () => {
    // Drift here means the database and the application disagree about what a
    // permission is called, which fails silently at runtime.
    for (const code of PERMISSIONS) {
      expect(migration, `missing in migration seed: ${code}`).toContain(`('${code}')`);
    }
  });
});

describe("role grants", () => {
  it("never grants the private journal permission to anyone", () => {
    for (const role of STAFF_ROLES) {
      for (const code of NEVER_GRANTABLE) {
        expect(ROLE_PERMISSIONS[role], `${role} must not hold ${code}`).not.toContain(code);
      }
    }
    expect(MEMBER_PERMISSIONS as readonly string[]).not.toContain("prayer_journal:read_any");
  });

  it("gives super_admin everything except ungrantable and pastoral appointments", () => {
    const expected = PERMISSIONS.filter(
      (code) => !NEVER_GRANTABLE.includes(code) && !code.startsWith("appointment:"),
    );
    expect([...ROLE_PERMISSIONS.super_admin].sort()).toEqual([...expected].sort());
  });

  it("keeps the prayer team scoped to assigned requests", () => {
    expect(can("prayer_team", "prayer_request:read_assigned")).toBe(true);
    expect(can("prayer_team", "prayer_request:read_all")).toBe(false);
    expect(can("prayer_team", "prayer_request:export")).toBe(false);
  });

  it("does not let reviewers or editors publish outside their remit", () => {
    expect(can("content_reviewer", "devotional:publish")).toBe(false);
    expect(can("content_reviewer", "testimony:publish")).toBe(true);
    expect(can("devotional_editor", "devotional:publish")).toBe(true);
    expect(can("devotional_editor", "event:publish")).toBe(false);
  });

  it("grants a member no administrative capability", () => {
    expect(MEMBER_PERMISSIONS.length).toBeGreaterThan(0);
    for (const code of MEMBER_PERMISSIONS) {
      expect(code.startsWith("role:")).toBe(false);
      expect(code.startsWith("permission:")).toBe(false);
      expect(code.startsWith("settings:")).toBe(false);
      expect(code.startsWith("audit:")).toBe(false);
      expect(code.endsWith(":read_all")).toBe(false);
    }
    expect(can(MEMBER_ROLE, "role:grant")).toBe(false);
    expect(can(MEMBER_ROLE, "prayer_journal:read_any")).toBe(false);
  });

  it("keeps church_admin short of granting roles and reading contact details", () => {
    expect(can("church_admin", "role:grant")).toBe(false);
    expect(can("church_admin", "permission:assign")).toBe(false);
    expect(can("church_admin", "member:read_contact")).toBe(false);
    expect(can("church_admin", "devotional:publish")).toBe(true);
  });

  it("lets administrators create accounts but not other staff", () => {
    expect(can("super_admin", "member:create")).toBe(true);
    expect(can("church_admin", "member:create")).toBe(true);
    expect(can("pastor", "member:create")).toBe(false);
    expect(can("devotional_editor", "member:create")).toBe(false);
    expect(can("member", "member:create")).toBe(false);
  });

  it("scopes appointments to pastor and church_admin (not super_admin)", () => {
    expect(can("pastor", "appointment:read")).toBe(true);
    expect(can("pastor", "appointment:manage")).toBe(true);
    expect(can("church_admin", "appointment:read")).toBe(true);
    expect(can("super_admin", "appointment:read")).toBe(false);
    expect(can("super_admin", "appointment:manage")).toBe(false);
    expect(can("member", "appointment:create")).toBe(true);
    expect(can("member", "appointment:read_own")).toBe(true);
    expect(can("member", "appointment:read")).toBe(false);
  });
});
