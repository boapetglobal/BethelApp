"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fromZonedTime } from "date-fns-tz";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["pending", "confirmed", "declined", "cancelled", "completed"]);

function toInstant(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return null;
  const date = fromZonedTime(value, CHURCH_TIMEZONE);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function reviewAppointmentAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/appointments");
  if (!access.permissions.has("appointment:update") && !access.permissions.has("appointment:manage")) {
    redirect("/admin/appointments?error=denied");
  }

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const confirmedAtRaw = String(formData.get("confirmedAt") ?? "");
  const staffNote = String(formData.get("staffNote") ?? "").trim().slice(0, 2000);

  if (!UUID.test(id) || !STATUSES.has(status)) redirect("/admin/appointments?error=invalid");

  const confirmedAt = confirmedAtRaw ? toInstant(confirmedAtRaw) : null;
  if (confirmedAtRaw && !confirmedAt) redirect("/admin/appointments?error=time");
  if (status === "confirmed" && !confirmedAt) redirect("/admin/appointments?error=confirm_time");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/appointments?error=config");

  const patch: Record<string, unknown> = {
    status,
    staff_note: staffNote || null,
    handled_by: access.user.id,
    reviewed_at: new Date().toISOString(),
  };
  if (confirmedAt) patch.confirmed_at = confirmedAt;
  if (status === "declined" || status === "cancelled") patch.confirmed_at = null;

  const { error } = await supabase.from("appointments").update(patch).eq("id", id);
  if (error) redirect("/admin/appointments?error=save");

  await supabase.rpc("record_audit", {
    action: `appointment.${status}`,
    entity_type: "appointment",
    entity_id: id,
    diff: { status, hasConfirmedAt: Boolean(confirmedAt) },
  });

  revalidatePath("/admin/appointments");
  revalidatePath("/appointments");
  redirect("/admin/appointments?saved=1");
}
