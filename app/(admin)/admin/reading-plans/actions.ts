"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "reading-plan"
  );
}

export async function createReadingPlanAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/reading-plans");
  if (!access.permissions.has("bible_plan:create")) {
    redirect("/admin/reading-plans?error=denied");
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (title.length < 2 || title.length > 160 || description.length > 2000) {
    redirect("/admin/reading-plans?error=invalid");
  }

  const supabase = await createClient();
  if (!supabase) redirect("/admin/reading-plans?error=config");

  const base = slugify(title);
  let slug = base;
  for (let attempt = 2; attempt < 30; attempt += 1) {
    const { data } = await supabase
      .from("reading_plans")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!data) break;
    slug = `${base}-${attempt}`;
  }

  const { data, error } = await supabase
    .from("reading_plans")
    .insert({
      slug,
      title,
      description: description || null,
      status: "draft",
      created_by: access.user.id,
      updated_by: access.user.id,
    })
    .select("id")
    .single();

  if (error || !data) redirect("/admin/reading-plans?error=save");

  await supabase.rpc("record_audit", {
    action: "reading_plan.create",
    entity_type: "reading_plan",
    entity_id: data.id,
    diff: { title, slug },
  });

  revalidatePath("/admin/reading-plans");
  redirect(`/admin/reading-plans/${data.id}?saved=created`);
}

export async function updateReadingPlanAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const back = `/admin/reading-plans/${id}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("bible_plan:update")) redirect(`${back}?error=denied`);
  if (!UUID.test(id)) redirect("/admin/reading-plans?error=invalid");

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "draft");

  if (
    title.length < 2 ||
    title.length > 160 ||
    description.length > 2000 ||
    (status !== "draft" && status !== "published")
  ) {
    redirect(`${back}?error=invalid`);
  }

  if (status === "published" && !access.permissions.has("bible_plan:publish")) {
    redirect(`${back}?error=denied`);
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  if (status === "published") {
    const { count } = await supabase
      .from("reading_plan_days")
      .select("*", { count: "exact", head: true })
      .eq("plan_id", id);
    if (!count) redirect(`${back}?error=empty`);
  }

  const { error } = await supabase
    .from("reading_plans")
    .update({
      title,
      description: description || null,
      status,
      updated_by: access.user.id,
    })
    .eq("id", id);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "reading_plan.update",
    entity_type: "reading_plan",
    entity_id: id,
    diff: { title, status },
  });

  revalidatePath("/admin/reading-plans");
  revalidatePath(back);
  revalidatePath("/reading-plans");
  redirect(`${back}?saved=updated`);
}

export async function addReadingDayAction(formData: FormData): Promise<void> {
  const planId = String(formData.get("planId") ?? "");
  const back = `/admin/reading-plans/${planId}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("bible_plan:update")) redirect(`${back}?error=denied`);
  if (!UUID.test(planId)) redirect("/admin/reading-plans?error=invalid");

  const reference = String(formData.get("reference") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const requested = Number(formData.get("dayNumber") ?? 0);

  if (
    reference.length < 2 ||
    reference.length > 240 ||
    title.length > 160 ||
    notes.length > 2000
  ) {
    redirect(`${back}?error=invalid`);
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  let dayNumber = requested;
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 365) {
    const { data: last } = await supabase
      .from("reading_plan_days")
      .select("day_number")
      .eq("plan_id", planId)
      .order("day_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    dayNumber = Number(last?.day_number ?? 0) + 1;
  }

  if (dayNumber > 365) redirect(`${back}?error=invalid`);

  const { error } = await supabase.from("reading_plan_days").insert({
    plan_id: planId,
    day_number: dayNumber,
    title: title || null,
    reference,
    notes: notes || null,
  });

  if (error) redirect(`${back}?error=duplicate`);

  await supabase.rpc("record_audit", {
    action: "reading_plan.day_add",
    entity_type: "reading_plan",
    entity_id: planId,
    diff: { day: dayNumber },
  });

  revalidatePath("/admin/reading-plans");
  revalidatePath(back);
  revalidatePath("/reading-plans");
  redirect(`${back}?saved=day`);
}

export async function updateReadingDayAction(formData: FormData): Promise<void> {
  const planId = String(formData.get("planId") ?? "");
  const dayId = String(formData.get("dayId") ?? "");
  const back = `/admin/reading-plans/${planId}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("bible_plan:update")) redirect(`${back}?error=denied`);
  if (!UUID.test(planId) || !UUID.test(dayId)) redirect("/admin/reading-plans?error=invalid");

  const reference = String(formData.get("reference") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (
    reference.length < 2 ||
    reference.length > 240 ||
    title.length > 160 ||
    notes.length > 2000
  ) {
    redirect(`${back}?error=invalid`);
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { error } = await supabase
    .from("reading_plan_days")
    .update({ title: title || null, reference, notes: notes || null })
    .eq("id", dayId)
    .eq("plan_id", planId);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "reading_plan.day_update",
    entity_type: "reading_plan",
    entity_id: planId,
    diff: { day_id: dayId },
  });

  revalidatePath(back);
  revalidatePath("/reading-plans");
  redirect(`${back}?saved=day`);
}

export async function deleteReadingDayAction(formData: FormData): Promise<void> {
  const planId = String(formData.get("planId") ?? "");
  const dayId = String(formData.get("dayId") ?? "");
  const back = `/admin/reading-plans/${planId}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("bible_plan:update")) redirect(`${back}?error=denied`);
  if (!UUID.test(planId) || !UUID.test(dayId)) redirect("/admin/reading-plans?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const [{ data: plan }, { count }] = await Promise.all([
    supabase.from("reading_plans").select("status").eq("id", planId).maybeSingle(),
    supabase
      .from("reading_plan_days")
      .select("*", { count: "exact", head: true })
      .eq("plan_id", planId),
  ]);

  if (plan?.status === "published" && (count ?? 0) <= 1) {
    redirect(`${back}?error=lastday`);
  }

  const { error } = await supabase
    .from("reading_plan_days")
    .delete()
    .eq("id", dayId)
    .eq("plan_id", planId);

  if (error) redirect(`${back}?error=save`);

  await supabase.rpc("record_audit", {
    action: "reading_plan.day_delete",
    entity_type: "reading_plan",
    entity_id: planId,
    diff: { day_id: dayId },
  });

  revalidatePath(back);
  revalidatePath("/reading-plans");
  redirect(`${back}?saved=day`);
}
