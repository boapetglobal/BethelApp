"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import type { Permission } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";

const STATUSES = ["submitted", "received", "assigned", "follow_up", "resolved", "archived"];

async function authorise(action: string): Promise<{ userId: string } | { error: string }> {
  const access = await getAdminAccess();
  if (access.status !== "ok") return { error: "You do not have administrative access." };

  const needed: Record<string, Permission> = {
    view: "prayer_request:read_assigned",
    update: "prayer_request:update_status",
    assign: "prayer_request:assign",
  };
  const permission = needed[action] ?? "prayer_request:update_status";

  const allowed =
    access.permissions.has(permission) || access.permissions.has("prayer_request:read_all");
  if (!allowed) return { error: "Your role does not allow that." };

  return { userId: access.user.id };
}

async function audit(action: string, id: string, diff: Record<string, unknown>) {
  const supabase = await createClient();
  if (!supabase) return;
  await supabase.rpc("record_audit", {
    action,
    entity_type: "church_prayer_request",
    entity_id: id,
    diff,
  });
}

export async function updateStatusAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !STATUSES.includes(status)) redirect("/admin/prayer-requests?error=invalid");

  const auth = await authorise("update");
  if ("error" in auth) redirect(`/admin/prayer-requests/${id}?error=denied`);

  const supabase = await createClient();
  if (!supabase) redirect("/admin/prayer-requests?error=config");

  const patch: Record<string, unknown> = { status };
  if (status === "resolved") patch.resolved_at = new Date().toISOString();

  const { error } = await supabase.from("church_prayer_requests").update(patch).eq("id", id);
  if (error) redirect(`/admin/prayer-requests/${id}?error=save`);

  await audit("prayer_request.status", id, { status });
  revalidatePath("/admin/prayer-requests");
  revalidatePath(`/admin/prayer-requests/${id}`);
  redirect(`/admin/prayer-requests/${id}?saved=status`);
}

export async function assignToMeAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/prayer-requests?error=invalid");

  const auth = await authorise("assign");
  if ("error" in auth) redirect(`/admin/prayer-requests/${id}?error=denied`);

  const supabase = await createClient();
  if (!supabase) redirect("/admin/prayer-requests?error=config");

  const { error } = await supabase
    .from("church_prayer_requests")
    .update({ assigned_to: auth.userId, status: "assigned" })
    .eq("id", id);

  if (error) redirect(`/admin/prayer-requests/${id}?error=save`);

  await audit("prayer_request.assign", id, { assigned_to: auth.userId });
  revalidatePath("/admin/prayer-requests");
  revalidatePath(`/admin/prayer-requests/${id}`);
  redirect(`/admin/prayer-requests/${id}?saved=assigned`);
}

export async function saveNotesAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const notes = String(formData.get("internalNotes") ?? "").slice(0, 8000);
  if (!id) redirect("/admin/prayer-requests?error=invalid");

  const auth = await authorise("update");
  if ("error" in auth) redirect(`/admin/prayer-requests/${id}?error=denied`);

  const supabase = await createClient();
  if (!supabase) redirect("/admin/prayer-requests?error=config");

  const { error } = await supabase
    .from("church_prayer_requests")
    .update({ internal_notes: notes || null })
    .eq("id", id);

  if (error) redirect(`/admin/prayer-requests/${id}?error=save`);

  await audit("prayer_request.notes", id, { length: notes.length });
  revalidatePath(`/admin/prayer-requests/${id}`);
  redirect(`/admin/prayer-requests/${id}?saved=notes`);
}
