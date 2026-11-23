import "server-only";

import { createClient } from "@/lib/supabase/server";

export type AdminPrayerRequest = {
  id: string;
  title: string;
  body: string;
  status: string;
  createdAt: string;
  assignedTo: string | null;
  isAnonymous: boolean;
  isConfidential: boolean;
  wantsFollowUp: boolean;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  internalNotes: string | null;
  categoryName: string | null;
  consentAt: string | null;
};

type Row = Record<string, unknown>;

const SELECT = `
  id, title, body, status, created_at, assigned_to, is_anonymous, is_confidential,
  wants_follow_up, contact_name, contact_email, contact_phone, internal_notes,
  consent_at, prayer_categories ( name )
`;

function toRequest(row: Row): AdminPrayerRequest {
  const relation = row.prayer_categories as { name?: string } | Array<{ name?: string }> | null;
  const category = Array.isArray(relation) ? relation[0] : relation;

  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body),
    status: String(row.status),
    createdAt: String(row.created_at),
    assignedTo: (row.assigned_to as string | null) ?? null,
    isAnonymous: row.is_anonymous === true,
    isConfidential: row.is_confidential === true,
    wantsFollowUp: row.wants_follow_up === true,
    contactName: (row.contact_name as string | null) ?? null,
    contactEmail: (row.contact_email as string | null) ?? null,
    contactPhone: (row.contact_phone as string | null) ?? null,
    internalNotes: (row.internal_notes as string | null) ?? null,
    categoryName: category?.name ?? null,
    consentAt: (row.consent_at as string | null) ?? null,
  };
}

/** RLS scopes the result: the team sees assigned rows only. */
export async function listPrayerRequests(status?: string): Promise<AdminPrayerRequest[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  let query = supabase
    .from("church_prayer_requests")
    .select(SELECT)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(50);

  if (status && status !== "all") query = query.eq("status", status);

  const { data } = await query;
  return (data ?? []).map((row) => toRequest(row as Row));
}

export async function getPrayerRequest(id: string): Promise<AdminPrayerRequest | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("church_prayer_requests")
    .select(SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  return data ? toRequest(data as Row) : null;
}

export async function listPrayerCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("prayer_categories")
    .select("id, name")
    .order("sort_order");

  return (data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
}
