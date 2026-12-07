"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromZonedTime } from "date-fns-tz";

import { getAdminAccess, getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toInstant(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const date = fromZonedTime(value, CHURCH_TIMEZONE);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function bookAppointmentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/signup?next=${encodeURIComponent("/appointments?resume=1")}`);
  }

  const typeId = String(formData.get("typeId") ?? "");
  const preferredAt = toInstant(String(formData.get("preferredAt") ?? ""));
  const note = String(formData.get("memberNote") ?? "").trim().slice(0, 2000);
  const phone = String(formData.get("contactPhone") ?? "").trim().slice(0, 40);

  if (!UUID.test(typeId)) redirect("/appointments?error=type");
  if (!preferredAt) redirect("/appointments?error=time");
  if (new Date(preferredAt).getTime() < Date.now() - 5 * 60 * 1000) {
    redirect("/appointments?error=past");
  }

  const supabase = await createClient();
  if (!supabase) redirect("/appointments?error=config");

  const { data: type } = await supabase
    .from("appointment_types")
    .select("id, duration_minutes, is_active")
    .eq("id", typeId)
    .maybeSingle();

  if (!type || type.is_active !== true) redirect("/appointments?error=type");

  const { data: inserted, error } = await supabase
    .from("appointments")
    .insert({
      user_id: user.id,
      type_id: typeId,
      preferred_at: preferredAt,
      duration_minutes: Number(type.duration_minutes ?? 30),
      status: "pending",
      member_note: note || null,
      contact_phone: phone || null,
    })
    .select("id")
    .single();

  if (error) redirect("/appointments?error=save");

  await supabase.rpc("record_audit", {
    action: "appointment.create",
    entity_type: "appointment",
    entity_id: inserted?.id ?? null,
    diff: { preferred_at: preferredAt },
  });

  revalidatePath("/appointments");
  revalidatePath("/admin/appointments");
  redirect("/appointments?saved=requested");
}

export async function cancelMyAppointmentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/appointments");

  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/appointments?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect("/appointments?error=config");

  const { error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "pending");

  if (error) redirect("/appointments?error=save");

  await supabase.rpc("record_audit", {
    action: "appointment.cancel",
    entity_type: "appointment",
    entity_id: id,
    diff: { status: "cancelled" },
  });

  revalidatePath("/appointments");
  revalidatePath("/admin/appointments");
  redirect("/appointments?saved=cancelled");
}
