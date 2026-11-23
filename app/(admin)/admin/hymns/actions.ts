"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/validation/devotional";

async function authorise(permission: "hymn:create" | "hymn:publish") {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

export async function createHymnAction(formData: FormData): Promise<void> {
  const actorId = await authorise("hymn:create");
  if (!actorId) redirect("/admin/hymns?error=denied");

  const title = String(formData.get("title") ?? "").trim();
  const lyrics = String(formData.get("lyrics") ?? "").trim();
  const copyright = String(formData.get("copyrightNote") ?? "").trim();

  if (title.length < 2) redirect("/admin/hymns?error=title");
  if (lyrics.length < 10) redirect("/admin/hymns?error=lyrics");
  // Guardrail: no hymn is published without a rights note.
  if (copyright.length < 3) redirect("/admin/hymns?error=copyright");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/hymns?error=config");

  const number = Number(formData.get("number"));

  const { error } = await supabase.from("hymns").insert({
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    title,
    number: Number.isInteger(number) && number > 0 ? number : null,
    author: String(formData.get("author") ?? "").trim() || null,
    category_id: String(formData.get("categoryId") ?? "") || null,
    scripture_reference: String(formData.get("scriptureReference") ?? "").trim() || null,
    lyrics,
    copyright_note: copyright,
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/hymns?error=save");

  await supabase.rpc("record_audit", {
    action: "hymn.create",
    entity_type: "hymn",
    entity_id: null,
    diff: { title },
  });

  revalidatePath("/hymns");
  revalidatePath("/admin/hymns");
  redirect("/admin/hymns?saved=created");
}

export async function publishHymnAction(formData: FormData): Promise<void> {
  const actorId = await authorise("hymn:publish");
  if (!actorId) redirect("/admin/hymns?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/hymns?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/hymns?error=config");

  const { error } = await supabase
    .from("hymns")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/hymns?error=save");

  await supabase.rpc("record_audit", {
    action: "hymn.publish",
    entity_type: "hymn",
    entity_id: id,
    diff: { status: "published" },
  });

  revalidatePath("/hymns");
  revalidatePath("/admin/hymns");
  redirect("/admin/hymns?saved=published");
}
