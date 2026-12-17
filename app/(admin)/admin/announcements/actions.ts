"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

type AnnouncementPermission =
  | "announcement:create"
  | "announcement:update"
  | "announcement:publish"
  | "announcement:delete";

type AnnouncementStatus = "draft" | "published" | "archived";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PRIORITIES = ["normal", "high", "urgent"] as const;
const STATUSES: AnnouncementStatus[] = ["draft", "published", "archived"];

async function authorise(permission: AnnouncementPermission) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

function parsePriority(value: FormDataEntryValue | null) {
  const raw = String(value ?? "normal");
  return (PRIORITIES as readonly string[]).includes(raw)
    ? (raw as (typeof PRIORITIES)[number])
    : "normal";
}

function parseStatus(value: FormDataEntryValue | null): AnnouncementStatus | null {
  const raw = String(value ?? "draft");
  return STATUSES.includes(raw as AnnouncementStatus) ? (raw as AnnouncementStatus) : null;
}

/** Date inputs have no zone; expiry is end of day in church time (WAT, UTC+1). */
function parseExpiry(value: FormDataEntryValue | null): string | null {
  const raw = String(value ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59+01:00` : null;
}

function revalidateAnnouncements(extra?: string) {
  revalidatePath("/announcements");
  revalidatePath("/");
  revalidatePath("/admin/announcements");
  if (extra) revalidatePath(extra);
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

  const { error } = await supabase.from("announcements").insert({
    title,
    message,
    priority: parsePriority(formData.get("priority")),
    expires_at: parseExpiry(formData.get("expiresAt")),
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/announcements?error=save");

  await supabase.rpc("record_audit", {
    action: "announcement.create",
    entity_type: "announcement",
    entity_id: null,
    diff: { title },
  });

  revalidateAnnouncements();
  redirect("/admin/announcements?saved=created");
}

export async function updateAnnouncementAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/announcements");
  if (!access.permissions.has("announcement:update")) {
    redirect("/admin/announcements?error=denied");
  }

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/announcements?error=invalid");
  const back = `/admin/announcements/${id}`;

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (title.length < 3) redirect(`${back}?error=title`);
  if (message.length < 3) redirect(`${back}?error=message`);

  const status = parseStatus(formData.get("status"));
  if (!status) redirect(`${back}?error=invalid`);

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { data: current } = await supabase
    .from("announcements")
    .select("status")
    .eq("id", id)
    .maybeSingle();

  if (!current) redirect("/admin/announcements?error=invalid");

  const publishChanged =
    (status === "published" && current.status !== "published") ||
    (current.status === "published" && status !== "published");
  if (publishChanged && !access.permissions.has("announcement:publish")) {
    redirect(`${back}?error=denied`);
  }

  const { error } = await supabase
    .from("announcements")
    .update({
      title,
      message,
      priority: parsePriority(formData.get("priority")),
      expires_at: parseExpiry(formData.get("expiresAt")),
      status,
      updated_by: access.user.id,
    })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "announcement.update",
    entity_type: "announcement",
    entity_id: id,
    diff: { title, status },
  });

  revalidateAnnouncements(back);
  redirect(`${back}?saved=updated`);
}

export async function publishAnnouncementAction(formData: FormData): Promise<void> {
  const actorId = await authorise("announcement:publish");
  if (!actorId) redirect("/admin/announcements?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/announcements?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/announcements?error=config");

  const { error } = await supabase
    .from("announcements")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/announcements?error=save");

  await supabase.rpc("record_audit", {
    action: "announcement.publish",
    entity_type: "announcement",
    entity_id: id,
    diff: { status: "published" },
  });

  revalidateAnnouncements();
  redirect("/admin/announcements?saved=published");
}

export async function unpublishAnnouncementAction(formData: FormData): Promise<void> {
  const actorId = await authorise("announcement:publish");
  if (!actorId) redirect("/admin/announcements?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/announcements?error=invalid");
  const back = `/admin/announcements/${id}`;

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { error } = await supabase
    .from("announcements")
    .update({ status: "draft", updated_by: actorId })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "announcement.unpublish",
    entity_type: "announcement",
    entity_id: id,
    diff: { status: "draft" },
  });

  revalidateAnnouncements(back);
  redirect(`${back}?saved=unpublished`);
}

export async function deleteAnnouncementAction(formData: FormData): Promise<void> {
  const actorId = await authorise("announcement:delete");
  if (!actorId) redirect("/admin/announcements?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/announcements?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/announcements?error=config");

  const { data: current } = await supabase
    .from("announcements")
    .select("title")
    .eq("id", id)
    .maybeSingle();

  if (!current) redirect("/admin/announcements?error=invalid");

  const { data: removed, error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) redirect(`/admin/announcements/${id}?error=save`);
  if (!removed) redirect(`/admin/announcements/${id}?error=denied`);

  await supabase.rpc("record_audit", {
    action: "announcement.delete",
    entity_type: "announcement",
    entity_id: id,
    diff: { title: String(current.title) },
  });

  revalidateAnnouncements();
  redirect("/admin/announcements?saved=deleted");
}
