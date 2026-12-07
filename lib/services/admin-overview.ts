import "server-only";

import { createClient } from "@/lib/supabase/server";

export type AdminActivity = {
  id: string;
  action: string;
  entityType: string | null;
  createdAt: string;
};

export type AdminOverview = {
  members: number | null;
  publishedDevotionals: number | null;
  sermons: number | null;
  upcomingEvents: number | null;
  scheduledDevotionals: number | null;
  draftDevotionals: number | null;
  testimoniesPending: number | null;
  prayerOpen: number | null;
  departmentRequests: number | null;
  draftReadingPlans: number | null;
  draftEvents: number | null;
  appointmentsPending: number | null;
  activity: AdminActivity[];
};

const EMPTY: AdminOverview = {
  members: null,
  publishedDevotionals: null,
  sermons: null,
  upcomingEvents: null,
  scheduledDevotionals: null,
  draftDevotionals: null,
  testimoniesPending: null,
  prayerOpen: null,
  departmentRequests: null,
  draftReadingPlans: null,
  draftEvents: null,
  appointmentsPending: null,
  activity: [],
};

type CountResult = { count: number | null; error: unknown };

function toCount(result: CountResult): number | null {
  return result.error ? null : (result.count ?? 0);
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const supabase = await createClient();
  if (!supabase) return EMPTY;

  const now = new Date().toISOString();

  const [
    members,
    publishedDevotionals,
    sermons,
    upcomingEvents,
    scheduledDevotionals,
    draftDevotionals,
    testimoniesPending,
    prayerOpen,
    departmentRequests,
    draftReadingPlans,
    draftEvents,
    appointmentsPending,
    activity,
  ] = await Promise.all([
    supabase.rpc("member_count"),
    supabase
      .from("devotionals")
      .select("*", { count: "exact", head: true })
      .eq("status", "published"),
    supabase.from("sermons").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase
      .from("events")
      .select("*", { count: "exact", head: true })
      .eq("status", "published")
      .gte("starts_at", now),
    supabase
      .from("devotionals")
      .select("*", { count: "exact", head: true })
      .eq("status", "scheduled"),
    supabase.from("devotionals").select("*", { count: "exact", head: true }).eq("status", "draft"),
    supabase
      .from("testimonies")
      .select("*", { count: "exact", head: true })
      .in("status", ["submitted", "under_review"]),
    supabase
      .from("church_prayer_requests")
      .select("*", { count: "exact", head: true })
      .is("deleted_at", null)
      .in("status", ["submitted", "received", "assigned", "follow_up"]),
    supabase
      .from("department_members")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("reading_plans")
      .select("*", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase.from("events").select("*", { count: "exact", head: true }).eq("status", "draft"),
    supabase
      .from("appointments")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("audit_logs")
      .select("id, action, entity_type, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  return {
    members: members.error ? null : Number(members.data ?? 0),
    publishedDevotionals: toCount(publishedDevotionals),
    sermons: toCount(sermons),
    upcomingEvents: toCount(upcomingEvents),
    scheduledDevotionals: toCount(scheduledDevotionals),
    draftDevotionals: toCount(draftDevotionals),
    testimoniesPending: toCount(testimoniesPending),
    prayerOpen: toCount(prayerOpen),
    departmentRequests: toCount(departmentRequests),
    draftReadingPlans: toCount(draftReadingPlans),
    draftEvents: toCount(draftEvents),
    appointmentsPending: toCount(appointmentsPending),
    activity: activity.error
      ? []
      : ((activity.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id),
          action: String(row.action),
          entityType: (row.entity_type as string | null) ?? null,
          createdAt: String(row.created_at),
        })),
  };
}

