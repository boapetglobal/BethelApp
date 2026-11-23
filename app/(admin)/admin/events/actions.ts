"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromZonedTime } from "date-fns-tz";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";
import { slugify } from "@/lib/validation/devotional";

async function authorise(permission: "event:create" | "event:publish") {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

/** `datetime-local` has no zone; interpret it as church time, never UTC. */
function toInstant(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  return fromZonedTime(value, CHURCH_TIMEZONE).toISOString();
}

export async function createEventAction(formData: FormData): Promise<void> {
  const actorId = await authorise("event:create");
  if (!actorId) redirect("/admin/events?error=denied");

  const title = String(formData.get("title") ?? "").trim();
  const startsAt = toInstant(String(formData.get("startsAt") ?? ""));
  if (title.length < 3) redirect("/admin/events?error=title");
  if (!startsAt) redirect("/admin/events?error=start");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/events?error=config");

  const endsRaw = String(formData.get("endsAt") ?? "");
  const endsAt = endsRaw ? toInstant(endsRaw) : null;
  if (endsAt && endsAt < startsAt) redirect("/admin/events?error=end");

  const onlineUrl = String(formData.get("onlineUrl") ?? "").trim();
  if (onlineUrl && !/^https:\/\//i.test(onlineUrl)) redirect("/admin/events?error=online");

  const { error } = await supabase.from("events").insert({
    slug: `${slugify(title)}-${Date.now().toString(36)}`,
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    category_id: String(formData.get("categoryId") ?? "") || null,
    starts_at: startsAt,
    ends_at: endsAt,
    venue: String(formData.get("venue") ?? "").trim() || null,
    address: String(formData.get("address") ?? "").trim() || null,
    online_url: onlineUrl || null,
    status: "draft",
    created_by: actorId,
  });

  if (error) redirect("/admin/events?error=save");

  await supabase.rpc("record_audit", {
    action: "event.create",
    entity_type: "event",
    entity_id: null,
    diff: { title },
  });

  revalidatePath("/events");
  revalidatePath("/admin/events");
  redirect("/admin/events?saved=created");
}

export async function publishEventAction(formData: FormData): Promise<void> {
  const actorId = await authorise("event:publish");
  if (!actorId) redirect("/admin/events?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/events?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/events?error=config");

  const { error } = await supabase
    .from("events")
    .update({ status: "published", updated_by: actorId })
    .eq("id", id);

  if (error) redirect("/admin/events?error=save");

  await supabase.rpc("record_audit", {
    action: "event.publish",
    entity_type: "event",
    entity_id: id,
    diff: { status: "published" },
  });

  revalidatePath("/events");
  revalidatePath("/admin/events");
  redirect("/admin/events?saved=published");
}
