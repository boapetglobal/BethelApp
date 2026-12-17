import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Announcement = {
  id: string;
  title: string;
  message: string;
  priority: "normal" | "high" | "urgent";
  publishedAt: string | null;
  expiresAt: string | null;
  status: string;
};

type Row = Record<string, unknown>;

const SELECT = "id, title, message, priority, published_at, expires_at, status";

function toAnnouncement(row: Row): Announcement {
  return {
    id: String(row.id),
    title: String(row.title),
    message: String(row.message),
    priority: (row.priority as Announcement["priority"]) ?? "normal",
    publishedAt: (row.published_at as string | null) ?? null,
    expiresAt: (row.expires_at as string | null) ?? null,
    status: String(row.status),
  };
}

export async function listActiveAnnouncements(limit = 5): Promise<Announcement[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("announcements")
    .select(SELECT)
    .eq("status", "published")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("priority", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(limit);

  return (data ?? []).map((row) => toAnnouncement(row as Row));
}

export async function listAdminAnnouncements(): Promise<Announcement[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("announcements")
    .select(SELECT)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((row) => toAnnouncement(row as Row));
}

export async function getAdminAnnouncement(id: string): Promise<Announcement | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("announcements")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();

  return data ? toAnnouncement(data as Row) : null;
}
