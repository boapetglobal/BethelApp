import "server-only";

import { createClient } from "@/lib/supabase/server";

type Row = Record<string, unknown>;

export type ReadingPlanSummary = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  dayCount: number;
  completedCount: number;
};

export type ReadingPlanDay = {
  id: string;
  dayNumber: number;
  title: string | null;
  reference: string;
  notes: string | null;
};

export type ReadingPlanDetail = ReadingPlanSummary & {
  days: ReadingPlanDay[];
  completed: number[];
};

export type AdminReadingPlan = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  publishedAt: string | null;
  days: ReadingPlanDay[];
};

function mapDay(row: Row): ReadingPlanDay {
  return {
    id: String(row.id),
    dayNumber: Number(row.day_number ?? 1),
    title: (row.title as string | null) ?? null,
    reference: String(row.reference ?? ""),
    notes: (row.notes as string | null) ?? null,
  };
}

export async function listReadingPlans(): Promise<ReadingPlanSummary[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("reading_plan_directory");
  return ((data ?? []) as Row[]).map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    dayCount: Number(row.day_count ?? 0),
    completedCount: Number(row.completed_count ?? 0),
  }));
}

export async function getReadingPlan(
  slug: string,
  userId: string | null,
): Promise<ReadingPlanDetail | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data: plan } = await supabase
    .from("reading_plans")
    .select("id, slug, title, description")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!plan) return null;
  const row = plan as Row;

  const [{ data: dayRows }, progressResult] = await Promise.all([
    supabase
      .from("reading_plan_days")
      .select("id, day_number, title, reference, notes")
      .eq("plan_id", String(row.id))
      .order("day_number", { ascending: true }),
    userId
      ? supabase
          .from("reading_plan_progress")
          .select("day_number")
          .eq("plan_id", String(row.id))
          .eq("user_id", userId)
      : Promise.resolve({ data: [] as Row[] }),
  ]);

  const days = ((dayRows ?? []) as Row[]).map(mapDay);
  const dayNumbers = new Set(days.map((day) => day.dayNumber));
  const completed = ((progressResult.data ?? []) as Row[])
    .map((entry) => Number(entry.day_number))
    .filter((dayNumber) => dayNumbers.has(dayNumber));

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    dayCount: days.length,
    completedCount: completed.length,
    days,
    completed,
  };
}

export async function listAdminReadingPlans(): Promise<
  Array<Omit<AdminReadingPlan, "days"> & { dayCount: number }>
> {
  const supabase = await createClient();
  if (!supabase) return [];

  const [plansResult, daysResult] = await Promise.all([
    supabase
      .from("reading_plans")
      .select("id, slug, title, description, status, published_at")
      .order("created_at", { ascending: false }),
    supabase.from("reading_plan_days").select("plan_id"),
  ]);

  const counts = new Map<string, number>();
  for (const day of (daysResult.data ?? []) as Row[]) {
    const key = String(day.plan_id);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return ((plansResult.data ?? []) as Row[]).map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    status: String(row.status),
    publishedAt: (row.published_at as string | null) ?? null,
    dayCount: counts.get(String(row.id)) ?? 0,
  }));
}

export async function getAdminReadingPlan(id: string): Promise<AdminReadingPlan | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data: plan } = await supabase
    .from("reading_plans")
    .select("id, slug, title, description, status, published_at")
    .eq("id", id)
    .maybeSingle();

  if (!plan) return null;
  const row = plan as Row;

  const { data: dayRows } = await supabase
    .from("reading_plan_days")
    .select("id, day_number, title, reference, notes")
    .eq("plan_id", id)
    .order("day_number", { ascending: true });

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    status: String(row.status),
    publishedAt: (row.published_at as string | null) ?? null,
    days: ((dayRows ?? []) as Row[]).map(mapDay),
  };
}
