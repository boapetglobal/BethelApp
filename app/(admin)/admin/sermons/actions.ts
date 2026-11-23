"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/validation/devotional";

async function authorise(permission: "sermon:create" | "sermon:publish") {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  if (!access.permissions.has(permission)) return null;
  return access.user.id;
}

function revalidateMedia() {
  revalidatePath("/media");
  revalidatePath("/admin/sermons");
}

export async function createSermonAction(formData: FormData): Promise<void> {
  const actorId = await authorise("sermon:create");
  if (!actorId) redirect("/admin/sermons?error=denied");

  const title = String(formData.get("title") ?? "").trim();
  const audioUrl = String(formData.get("audioUrl") ?? "").trim();
  if (title.length < 3) redirect("/admin/sermons?error=title");
  if (audioUrl && !/^https:\/\//i.test(audioUrl)) redirect("/admin/sermons?error=audio");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/sermons?error=config");

  const preachedAt = String(formData.get("preachedAt") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");

  const { error } = await supabase.from("sermons").insert({
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    title,
    speaker: String(formData.get("speaker") ?? "").trim() || null,
    preached_at: /^\d{4}-\d{2}-\d{2}$/.test(preachedAt) ? preachedAt : null,
    category_id: categoryId || null,
    scripture_reference: String(formData.get("scriptureReference") ?? "").trim() || null,
    description: String(formData.get("description") ?? "").trim() || null,
    thumbnail_url: String(formData.get("thumbnailUrl") ?? "").trim() || null,
    audio_url: audioUrl || null,
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/sermons?error=save");

  await supabase.rpc("record_audit", {
    action: "sermon.create",
    entity_type: "sermon",
    entity_id: null,
    diff: { title },
  });

  revalidateMedia();
  redirect("/admin/sermons?saved=created");
}

export async function publishSermonAction(formData: FormData): Promise<void> {
  const actorId = await authorise("sermon:publish");
  if (!actorId) redirect("/admin/sermons?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/sermons?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/sermons?error=config");

  const { error } = await supabase
    .from("sermons")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/sermons?error=save");

  await supabase.rpc("record_audit", {
    action: "sermon.publish",
    entity_type: "sermon",
    entity_id: id,
    diff: { status: "published" },
  });

  revalidateMedia();
  redirect("/admin/sermons?saved=published");
}
