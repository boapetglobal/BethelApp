import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type AppointmentType = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  durationMinutes: number;
};

export type Appointment = {
  id: string;
  typeName: string | null;
  preferredAt: string;
  confirmedAt: string | null;
  durationMinutes: number;
  status: "pending" | "confirmed" | "declined" | "cancelled" | "completed";
  memberNote: string | null;
  staffNote: string | null;
  contactPhone: string | null;
  createdAt: string;
};

export type AdminAppointment = Appointment & {
  requesterName: string;
  requesterEmail: string | null;
  userId: string;
};

type Row = Record<string, unknown>;

export async function listAppointmentTypes(): Promise<AppointmentType[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("appointment_types")
    .select("id, slug, name, description, duration_minutes")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  return ((data ?? []) as Row[]).map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    durationMinutes: Number(row.duration_minutes ?? 30),
  }));
}

function mapAppointment(row: Row): Appointment {
  const rel = row.appointment_types as { name?: string } | Array<{ name?: string }> | null;
  const type = Array.isArray(rel) ? rel[0] : rel;
  const status = String(row.status);
  const allowed = ["pending", "confirmed", "declined", "cancelled", "completed"] as const;
  return {
    id: String(row.id),
    typeName: type?.name ?? null,
    preferredAt: String(row.preferred_at),
    confirmedAt: (row.confirmed_at as string | null) ?? null,
    durationMinutes: Number(row.duration_minutes ?? 30),
    status: (allowed.includes(status as (typeof allowed)[number]) ? status : "pending") as Appointment["status"],
    memberNote: (row.member_note as string | null) ?? null,
    staffNote: (row.staff_note as string | null) ?? null,
    contactPhone: (row.contact_phone as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

export async function listMyAppointments(userId: string): Promise<Appointment[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("appointments")
    .select("id, preferred_at, confirmed_at, duration_minutes, status, member_note, staff_note, contact_phone, created_at, appointment_types(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  return ((data ?? []) as Row[]).map(mapAppointment);
}

export async function listAdminAppointments(status?: string): Promise<AdminAppointment[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  let query = supabase
    .from("appointments")
    .select("id, user_id, preferred_at, confirmed_at, duration_minutes, status, member_note, staff_note, contact_phone, created_at, appointment_types(name)")
    .order("preferred_at", { ascending: true })
    .limit(100);

  if (status === "pending") query = query.eq("status", "pending");
  else if (status === "confirmed") query = query.eq("status", "confirmed");
  else if (status === "past") query = query.in("status", ["declined", "cancelled", "completed"]);

  const { data } = await query;
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return [];

  const ids = [...new Set(rows.map((row) => String(row.user_id)))];
  const admin = createAdminClient();
  const profileMap = new Map<string, { name: string; email: string | null }>();
  if (admin) {
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, display_name, email")
      .in("id", ids);
    for (const p of (profiles ?? []) as Row[]) {
      profileMap.set(String(p.id), {
        name: String(p.display_name ?? "Member"),
        email: (p.email as string | null) ?? null,
      });
    }
  }

  return rows.map((row) => {
    const profile = profileMap.get(String(row.user_id));
    return {
      ...mapAppointment(row),
      userId: String(row.user_id),
      requesterName: profile?.name ?? "Member",
      requesterEmail: profile?.email ?? null,
    };
  });
}
