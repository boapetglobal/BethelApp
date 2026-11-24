"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/validation/devotional";

async function authorise(permission: "course:create" | "course:publish") {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

export async function createCourseAction(formData: FormData): Promise<void> {
  const actorId = await authorise("course:create");
  if (!actorId) redirect("/admin/courses?error=denied");

  const title = String(formData.get("title") ?? "").trim();
  if (title.length < 3) redirect("/admin/courses?error=title");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/courses?error=config");

  const level = String(formData.get("level") ?? "foundation");

  const { error } = await supabase.from("courses").insert({
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    level: ["foundation", "growing", "leadership"].includes(level) ? level : "foundation",
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/courses?error=save");

  revalidatePath("/courses");
  redirect("/admin/courses?saved=created");
}

export async function publishCourseAction(formData: FormData): Promise<void> {
  const actorId = await authorise("course:publish");
  if (!actorId) redirect("/admin/courses?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/courses?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/courses?error=config");

  const { error } = await supabase
    .from("courses")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/courses?error=save");

  revalidatePath("/courses");
  redirect("/admin/courses?saved=published");
}
