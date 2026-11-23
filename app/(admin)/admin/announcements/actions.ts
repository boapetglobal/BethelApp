"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

async function authorise(permission: "announcement:create" | "announcement:publish") {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

export async function createAnnouncementAction(formData: FormData): Promise<void> {
  const actorId = await authorise("announcement:create");
  if (!actorId) redirect("/admin/announcements?error=denied");

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (title.length < 3) redirect("/admin/announcements?error=title");
  if (message.length < 3) redirect("/admin/announcements?error=message");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/announcements?error=config");

  const priority = String(formData.get("priority") ?? "normal");
  const expires = String(formData.get("expiresAt") ?? "");

  const { error } = await supabase.from("announcements").insert({
    title,
    message,
    priority: ["normal", "high", "urgent"].includes(priority) ? priority : "normal",
    expires_at: /^\d{4}-\d{2}-\d{2}$/.test(expires) ? `${expires}T23:59:59+01:00` : null,
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/announcements?error=save");

  revalidatePath("/announcements");
  redirect("/admin/announcements?saved=created");
}

export async function publishAnnouncementAction(formData: FormData): Promise<void> {
  const actorId = await authorise("announcement:publish");
  if (!actorId) redirect("/admin/announcements?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/announcements?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/announcements?error=config");

  const { error } = await supabase
    .from("announcements")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/announcements?error=save");

  revalidatePath("/announcements");
  revalidatePath("/");
  redirect("/admin/announcements?saved=published");
}
