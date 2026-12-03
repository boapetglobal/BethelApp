import "server-only";

import { createClient } from "@/lib/supabase/server";

export type ChurchEvent = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  startsAt: string;
  endsAt: string | null;
  venue: string | null;
  address: string | null;
  onlineUrl: string | null;
  registrationRequired: boolean;
  status: string;
};

type Row = Record<string, unknown>;

const SELECT = `id, slug, title, description, category_id, starts_at, ends_at, venue, address,
  online_url, registration_required, status, event_categories ( name )`;

function toEvent(row: Row): ChurchEvent {
  const relation = row.event_categories as { name?: string } | Array<{ name?: string }> | null;
  const category = Array.isArray(relation) ? relation[0] : relation;
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    categoryId: (row.category_id as string | null) ?? null,
    categoryName: category?.name ?? null,
    startsAt: String(row.starts_at),
    endsAt: (row.ends_at as string | null) ?? null,
    venue: (row.venue as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    onlineUrl: (row.online_url as string | null) ?? null,
    registrationRequired: row.registration_required === true,
    status: String(row.status),
  };
}

export async function listEvents(scope: "upcoming" | "past" | "all" = "upcoming") {
  const supabase = await createClient();
  if (!supabase) return [];

  const now = new Date().toISOString();
  let query = supabase
    .from("events")
    .select(SELECT)
    .eq("status", "published")
    .limit(40);

  if (scope === "upcoming") {
    query = query.gte("starts_at", now).order("starts_at", { ascending: true });
  } else if (scope === "past") {
    query = query.lt("starts_at", now).order("starts_at", { ascending: false });
  } else {
    query = query.order("starts_at", { ascending: false });
  }

  const { data } = await query;
  return (data ?? []).map((row) => toEvent(row as Row));
}

export async function getEvent(slug: string): Promise<ChurchEvent | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("events")
    .select(SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return data ? toEvent(data as Row) : null;
}

export async function listAdminEvents(): Promise<ChurchEvent[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("events")
    .select(SELECT)
    .order("starts_at", { ascending: false })
    .limit(100);
  return (data ?? []).map((row) => toEvent(row as Row));
}

export async function getAdminEvent(id: string): Promise<ChurchEvent | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.from("events").select(SELECT).eq("id", id).maybeSingle();
  return data ? toEvent(data as Row) : null;
}

export async function listEventCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.from("event_categories").select("id, name").order("sort_order");
  return (data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
}
