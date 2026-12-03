import "server-only";

import { createClient } from "@/lib/supabase/server";

type Row = Record<string, unknown>;

export type DepartmentSummary = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  memberCount: number;
  myStatus: "pending" | "active" | "suspended" | "declined" | null;
  myRole: "member" | "leader" | null;
};

export type DepartmentDetail = Omit<DepartmentSummary, "sortOrder"> & {
  leaderNames: string | null;
};

export type DepartmentMember = {
  userId: string;
  displayName: string;
  role: "member" | "leader";
  status: "pending" | "active" | "suspended" | "declined";
  joinedAt: string | null;
  requestedAt: string | null;
  note: string | null;
};

export type DepartmentMessage = {
  id: string;
  departmentId: string;
  authorId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
};

export type MyDepartment = {
  departmentId: string;
  slug: string | null;
  name: string | null;
  icon: string | null;
  status: "pending" | "active" | "suspended" | "declined";
  role: "member" | "leader";
  createdAt: string;
};

export type AdminDepartmentSummary = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  isActive: boolean;
  activeCount: number;
  pendingCount: number;
};

function statusOf(value: unknown): DepartmentSummary["myStatus"] {
  return value === "pending" || value === "active" || value === "suspended" || value === "declined"
    ? value
    : null;
}

function roleOf(value: unknown): DepartmentSummary["myRole"] {
  return value === "leader" || value === "member" ? value : null;
}

function mapSummary(row: Row): DepartmentSummary {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    icon: (row.icon as string | null) ?? null,
    sortOrder: Number(row.sort_order ?? 100),
    memberCount: Number(row.member_count ?? 0),
    myStatus: statusOf(row.my_status),
    myRole: roleOf(row.my_role),
  };
}

export async function listDepartments(): Promise<DepartmentSummary[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("department_directory");
  return ((data ?? []) as Row[]).map(mapSummary);
}

export async function getDepartment(slug: string): Promise<DepartmentDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("department_detail", { p_slug: slug });
  const row = (Array.isArray(data) ? data[0] : data) as Row | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    icon: (row.icon as string | null) ?? null,
    memberCount: Number(row.member_count ?? 0),
    myStatus: statusOf(row.my_status),
    myRole: roleOf(row.my_role),
    leaderNames: (row.leader_names as string | null) ?? null,
  };
}

export async function listDepartmentMembers(departmentId: string): Promise<DepartmentMember[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("department_member_list", { p_department: departmentId });
  return ((data ?? []) as Row[]).map((row) => ({
    userId: String(row.user_id),
    displayName: String(row.display_name ?? "Member"),
    role: row.role === "leader" ? "leader" : "member",
    status:
      row.status === "pending" ||
      row.status === "suspended" ||
      row.status === "declined"
        ? row.status
        : "active",
    joinedAt: (row.joined_at as string | null) ?? null,
    requestedAt: (row.requested_at as string | null) ?? null,
    note: (row.note as string | null) ?? null,
  }));
}

function mapMessage(row: Row): DepartmentMessage {
  return {
    id: String(row.id),
    departmentId: String(row.department_id),
    authorId: (row.author_id as string | null) ?? null,
    authorName: String(row.author_name ?? "Member"),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

export async function listDepartmentMessages(
  departmentId: string,
  after?: string | null,
): Promise<DepartmentMessage[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  if (after) {
    const { data } = await supabase
      .from("department_messages")
      .select("id, department_id, author_id, author_name, body, created_at")
      .eq("department_id", departmentId)
      .gt("created_at", after)
      .order("created_at", { ascending: true })
      .limit(200);
    return ((data ?? []) as Row[]).map(mapMessage);
  }

  const { data } = await supabase
    .from("department_messages")
    .select("id, department_id, author_id, author_name, body, created_at")
    .eq("department_id", departmentId)
    .order("created_at", { ascending: false })
    .limit(100);

  return ((data ?? []) as Row[]).map(mapMessage).reverse();
}

export async function listMyDepartments(userId: string): Promise<MyDepartment[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("department_members")
    .select("department_id, status, role, created_at, departments ( slug, name, icon )")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  return ((data ?? []) as Row[]).map((row) => {
    const relation = row.departments as
      | { slug?: string; name?: string; icon?: string }
      | Array<{ slug?: string; name?: string; icon?: string }>
      | null;
    const department = Array.isArray(relation) ? relation[0] : relation;
    return {
      departmentId: String(row.department_id),
      slug: department?.slug ?? null,
      name: department?.name ?? null,
      icon: department?.icon ?? null,
      status:
        row.status === "pending" ||
        row.status === "suspended" ||
        row.status === "declined"
          ? row.status
          : "active",
      role: row.role === "leader" ? "leader" : "member",
      createdAt: String(row.created_at),
    };
  });
}

export async function listAdminDepartments(): Promise<AdminDepartmentSummary[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const [departments, members] = await Promise.all([
    supabase
      .from("departments")
      .select("id, slug, name, description, icon, is_active, sort_order")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("department_members").select("department_id, status"),
  ]);

  const active = new Map<string, number>();
  const pending = new Map<string, number>();
  for (const row of (members.data ?? []) as Row[]) {
    const key = String(row.department_id);
    if (row.status === "active") active.set(key, (active.get(key) ?? 0) + 1);
    if (row.status === "pending") pending.set(key, (pending.get(key) ?? 0) + 1);
  }

  return ((departments.data ?? []) as Row[]).map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    icon: (row.icon as string | null) ?? null,
    isActive: Boolean(row.is_active),
    activeCount: active.get(String(row.id)) ?? 0,
    pendingCount: pending.get(String(row.id)) ?? 0,
  }));
}

export async function getAdminDepartment(slug: string) {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("departments")
    .select("id, slug, name, description, icon, sort_order, is_active")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) return null;
  const department = data as Row;
  const [members, messages] = await Promise.all([
    listDepartmentMembers(String(department.id)),
    listDepartmentMessages(String(department.id)),
  ]);

  return {
    id: String(department.id),
    slug: String(department.slug),
    name: String(department.name),
    description: (department.description as string | null) ?? null,
    icon: (department.icon as string | null) ?? null,
    sortOrder: Number(department.sort_order ?? 100),
    isActive: Boolean(department.is_active),
    members,
    messages,
  };
}
