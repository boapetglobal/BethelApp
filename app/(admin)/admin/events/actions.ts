"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromZonedTime } from "date-fns-tz";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";
import { slugify } from "@/lib/validation/devotional";

async function authorise(
  permission: "event:create" | "event:publish" | "event:update" | "event:delete",
) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  return access.permissions.has(permission) ? access.user.id : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

export async function updateEventAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/events");
  if (!access.permissions.has("event:update")) redirect("/admin/events?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/events?error=invalid");
  const back = `/admin/events/${id}`;

  const title = String(formData.get("title") ?? "").trim();
  const startsAt = toInstant(String(formData.get("startsAt") ?? ""));
  if (title.length < 3) redirect(`${back}?error=title`);
  if (!startsAt) redirect(`${back}?error=start`);

  const status = String(formData.get("status") ?? "draft");
  if (status !== "draft" && status !== "published" && status !== "archived") {
    redirect(`${back}?error=invalid`);
  }

  const endsRaw = String(formData.get("endsAt") ?? "");
  const endsAt = endsRaw ? toInstant(endsRaw) : null;
  if (endsAt && endsAt < startsAt) redirect(`${back}?error=end`);

  const onlineUrl = String(formData.get("onlineUrl") ?? "").trim();
  if (onlineUrl && !/^https:\/\//i.test(onlineUrl)) redirect(`${back}?error=online`);

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { data: current } = await supabase
    .from("events")
    .select("slug, status")
    .eq("id", id)
    .maybeSingle();

  if (!current) redirect("/admin/events?error=invalid");

  if (
    status === "published" &&
    current.status !== "published" &&
    !access.permissions.has("event:publish")
  ) {
    redirect(`${back}?error=denied`);
  }

  const { error } = await supabase
    .from("events")
    .update({
      title,
      description: String(formData.get("description") ?? "").trim() || null,
      category_id: String(formData.get("categoryId") ?? "") || null,
      starts_at: startsAt,
      ends_at: endsAt,
      venue: String(formData.get("venue") ?? "").trim() || null,
      address: String(formData.get("address") ?? "").trim() || null,
      online_url: onlineUrl || null,
      registration_required: formData.get("registrationRequired") === "on",
      status,
      updated_by: access.user.id,
    })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "event.update",
    entity_type: "event",
    entity_id: id,
    diff: { title, status },
  });

  revalidatePath("/events");
  revalidatePath(`/events/${current.slug}`);
  revalidatePath("/admin/events");
  revalidatePath(back);
  redirect(`${back}?saved=updated`);
}

export async function unpublishEventAction(formData: FormData): Promise<void> {
  const actorId = await authorise("event:publish");
  if (!actorId) redirect("/admin/events?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/events?error=invalid");
  const back = `/admin/events/${id}`;

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { data: current } = await supabase
    .from("events")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  if (!current) redirect("/admin/events?error=invalid");

  const { error } = await supabase
    .from("events")
    .update({ status: "draft", updated_by: actorId })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "event.unpublish",
    entity_type: "event",
    entity_id: id,
    diff: { status: "draft" },
  });

  revalidatePath("/events");
  revalidatePath(`/events/${current.slug}`);
  revalidatePath("/admin/events");
  revalidatePath(back);
  redirect(`${back}?saved=unpublished`);
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  const actorId = await authorise("event:delete");
  if (!actorId) redirect("/admin/events?error=denied");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/events?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/events?error=config");

  const { data: current } = await supabase
    .from("events")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  if (!current) redirect("/admin/events?error=invalid");

  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) redirect(`/admin/events/${id}?error=save`);

  await supabase.rpc("record_audit", {
    action: "event.delete",
    entity_type: "event",
    entity_id: id,
    diff: { slug: current.slug },
  });

  revalidatePath("/events");
  revalidatePath(`/events/${current.slug}`);
  revalidatePath("/admin/events");
  redirect("/admin/events?saved=deleted");
}
