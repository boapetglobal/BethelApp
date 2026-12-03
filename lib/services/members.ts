import "server-only";

import { createClient } from "@/lib/supabase/server";

type Row = Record<string, unknown>;

export type MemberSummary = {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  isMember: boolean;
  createdAt: string;
  lastSeenAt: string | null;
  roles: string[];
  departmentCount: number;
};

export type MemberDepartment = {
  name: string;
  slug: string;
  status: "pending" | "active" | "suspended" | "declined";
  role: "member" | "leader";
};

export type MemberDetail = MemberSummary & {
  onboardedAt: string | null;
  departments: MemberDepartment[];
};

export type RoleOption = {
  code: string;
  name: string;
  description: string | null;
};

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => String(item)) : [];
}

function mapSummary(row: Row): MemberSummary {
  return {
    id: String(row.id),
    displayName: String(row.display_name ?? "Member"),
    email: (row.email as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    isMember: Boolean(row.is_member),
    createdAt: String(row.created_at),
    lastSeenAt: (row.last_seen_at as string | null) ?? null,
    roles: toStringArray(row.roles),
    departmentCount: Number(row.department_count ?? 0),
  };
}

export async function listMembers(search: string, page: number, perPage = 25) {
  const supabase = await createClient();
  if (!supabase) return { members: [] as MemberSummary[], total: 0 };

  const offset = Math.max(0, page - 1) * perPage;
  const [countResult, rowsResult] = await Promise.all([
    supabase.rpc("admin_member_count", { p_search: search || null }),
    supabase.rpc("admin_member_directory", {
      p_search: search || null,
      p_limit: perPage,
      p_offset: offset,
    }),
  ]);

  return {
    members: ((rowsResult.data ?? []) as Row[]).map(mapSummary),
    total: Number(countResult.data ?? 0),
  };
}

export async function getMember(id: string): Promise<MemberDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("admin_member_detail", { p_id: id });
  const row = (Array.isArray(data) ? data[0] : data) as Row | undefined;
  if (!row) return null;

  const departments: MemberDepartment[] = Array.isArray(row.departments)
    ? (row.departments as Array<Record<string, unknown>>).map((department) => ({
        name: String(department.name ?? "Department"),
        slug: String(department.slug ?? ""),
        status:
          department.status === "pending" ||
          department.status === "suspended" ||
          department.status === "declined"
            ? department.status
            : "active",
        role: department.role === "leader" ? "leader" : "member",
      }))
    : [];

  return {
    ...mapSummary(row),
    onboardedAt: (row.onboarded_at as string | null) ?? null,
    departments,
  };
}

export async function listRoleOptions(): Promise<RoleOption[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("roles")
    .select("code, name, description")
    .order("name", { ascending: true });
  return ((data ?? []) as Row[]).map((row) => ({
    code: String(row.code),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
  }));
}
