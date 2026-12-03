"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ACTIONS = new Set([
  "approve",
  "decline",
  "suspend",
  "reactivate",
  "remove",
  "promote",
  "demote",
]);

const STATUS: Record<string, "active" | "declined" | "suspended"> = {
  approve: "active",
  reactivate: "active",
  decline: "declined",
  suspend: "suspended",
};

function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "department"
  );
}

export async function reviewMembershipAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const departmentId = String(formData.get("departmentId") ?? "");
  const memberId = String(formData.get("memberId") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const back = `/admin/departments/${slug}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("department:approve")) redirect(`${back}?error=denied`);
  if (!UUID.test(departmentId) || !UUID.test(memberId) || !ACTIONS.has(intent)) {
    redirect(`${back}?error=invalid`);
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const now = new Date().toISOString();
  let error: { message: string } | null = null;

  if (intent === "remove") {
    ({ error } = await supabase
      .from("department_members")
      .delete()
      .eq("department_id", departmentId)
      .eq("user_id", memberId));
  } else if (intent === "promote" || intent === "demote") {
    ({ error } = await supabase
      .from("department_members")
      .update({ role: intent === "promote" ? "leader" : "member" })
      .eq("department_id", departmentId)
      .eq("user_id", memberId));
  } else {
    const status = STATUS[intent];
    if (!status) redirect(`${back}?error=invalid`);
    const { data: current } = await supabase
      .from("department_members")
      .select("joined_at")
      .eq("department_id", departmentId)
      .eq("user_id", memberId)
      .maybeSingle();

    ({ error } = await supabase
      .from("department_members")
      .update({
        status,
        reviewed_by: access.user.id,
        reviewed_at: now,
        ...(status === "active" ? { joined_at: current?.joined_at ?? now } : {}),
      })
      .eq("department_id", departmentId)
      .eq("user_id", memberId));
  }

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: `department.${intent}`,
    entity_type: "department",
    entity_id: departmentId,
    diff: { member: memberId },
  });

  const { data: department } = await supabase
    .from("departments")
    .select("slug")
    .eq("id", departmentId)
    .maybeSingle();

  revalidatePath("/admin/departments");
  revalidatePath(back);
  revalidatePath("/departments");
  revalidatePath("/profile/departments");
  if (department?.slug) revalidatePath(`/departments/${department.slug}`);

  redirect(`${back}?saved=${intent}`);
}

export async function updateDepartmentAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const id = String(formData.get("id") ?? "");
  const back = `/admin/departments/${slug}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("department:manage")) redirect(`${back}?error=denied`);
  if (!UUID.test(id)) redirect(`${back}?error=invalid`);

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 100);
  const isActive = formData.get("isActive") === "on";

  if (name.length < 2 || name.length > 80 || description.length > 500) {
    redirect(`${back}?error=invalid`);
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { error } = await supabase
    .from("departments")
    .update({
      name,
      description: description || null,
      sort_order: Number.isFinite(sortOrder) ? Math.min(Math.max(sortOrder, 0), 999) : 100,
      is_active: isActive,
    })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "department.update",
    entity_type: "department",
    entity_id: id,
    diff: { name, is_active: isActive },
  });

  revalidatePath("/admin/departments");
  revalidatePath(back);
  revalidatePath("/departments");
  revalidatePath(`/departments/${slug}`);

  redirect(`${back}?saved=department`);
}

export async function createDepartmentAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/departments");
  if (!access.permissions.has("department:manage")) {
    redirect("/admin/departments?error=denied");
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (name.length < 2 || name.length > 80 || description.length > 500) {
    redirect("/admin/departments?error=invalid");
  }

  const supabase = await createClient();
  if (!supabase) redirect("/admin/departments?error=config");

  const base = slugify(name);
  let slug = base;
  for (let attempt = 2; attempt < 20; attempt += 1) {
    const { data } = await supabase.from("departments").select("id").eq("slug", slug).maybeSingle();
    if (!data) break;
    slug = `${base}-${attempt}`;
  }

  const { data, error } = await supabase
    .from("departments")
    .insert({ slug, name, description: description || null, sort_order: 200 })
    .select("id")
    .single();

  if (error || !data) redirect("/admin/departments?error=save");

  await supabase.rpc("record_audit", {
    action: "department.create",
    entity_type: "department",
    entity_id: data.id,
    diff: { name, slug },
  });

  revalidatePath("/admin/departments");
  revalidatePath("/departments");
  redirect(`/admin/departments/${slug}?saved=created`);
}
