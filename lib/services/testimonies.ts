import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Testimony = {
  id: string;
  title: string;
  body: string;
  displayName: string | null;
  isAnonymous: boolean;
  status: string;
  publishedAt: string | null;
};

type Row = Record<string, unknown>;

const SELECT = "id, title, body, display_name, is_anonymous, status, published_at";

function toTestimony(row: Row): Testimony {
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body),
    displayName: (row.display_name as string | null) ?? null,
    isAnonymous: row.is_anonymous === true,
    status: String(row.status),
    publishedAt: (row.published_at as string | null) ?? null,
  };
}

export async function listPublishedTestimonies(limit = 20): Promise<Testimony[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("testimonies")
    .select(SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => toTestimony(row as Row));
}

export async function listTestimoniesForReview(): Promise<Testimony[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("testimonies")
    .select(SELECT)
    .neq("status", "published")
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((row) => toTestimony(row as Row));
}
