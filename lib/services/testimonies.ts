import "server-only";

import { formatInTimeZone } from "date-fns-tz";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export type Testimony = {
  id: string;
  title: string;
  body: string;
  displayName: string | null;
  isAnonymous: boolean;
  status: string;
  publishedAt: string | null;
  audioPath: string | null;
  audioDurationSeconds: number | null;
  audioMimeType: string | null;
  audioUrl: string | null;
};

type Row = Record<string, unknown>;

const SELECT =
  "id, title, body, display_name, is_anonymous, status, published_at, audio_path, audio_duration_seconds, audio_mime_type";

function toTestimony(row: Row): Testimony {
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body ?? ""),
    displayName: (row.display_name as string | null) ?? null,
    isAnonymous: row.is_anonymous === true,
    status: String(row.status),
    publishedAt: (row.published_at as string | null) ?? null,
    audioPath: (row.audio_path as string | null) ?? null,
    audioDurationSeconds:
      row.audio_duration_seconds === null || row.audio_duration_seconds === undefined
        ? null
        : Number(row.audio_duration_seconds),
    audioMimeType: (row.audio_mime_type as string | null) ?? null,
    audioUrl: null,
  };
}

/**
 * Signs short-lived playback links with the service role. Only rows already
 * fetched under RLS reach this point, so an unapproved recording stays private.
 */
async function withAudioUrls(items: Testimony[]): Promise<Testimony[]> {
  const paths = [
    ...new Set(
      items.map((item) => item.audioPath).filter((path): path is string => Boolean(path)),
    ),
  ];
  if (paths.length === 0) return items;

  const admin = createAdminClient();
  if (!admin) return items;

  const { data } = await admin.storage.from("testimony-audio").createSignedUrls(paths, 3600);
  const urls = new Map(
    ((data ?? []) as Array<{ path: string; signedUrl: string }>).map((entry) => [
      entry.path,
      entry.signedUrl,
    ]),
  );

  return items.map((item) =>
    item.audioPath ? { ...item, audioUrl: urls.get(item.audioPath) ?? null } : item,
  );
}

export async function listPublishedTestimonies(
  options: { limit?: number; year?: number; month?: number } = {},
): Promise<Testimony[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const limit = options.limit ?? (options.year ? 200 : 50);
  let request = supabase
    .from("testimonies")
    .select(SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (options.year) {
    // Lagos is UTC+1 all year; month boundaries follow the church calendar.
    const pad = (value: number) => String(value).padStart(2, "0");
    const month = options.month;
    const start = new Date(`${options.year}-${pad(month ?? 1)}-01T00:00:00+01:00`);
    const end =
      month === 12
        ? new Date(`${options.year + 1}-01-01T00:00:00+01:00`)
        : month
          ? new Date(`${options.year}-${pad(month + 1)}-01T00:00:00+01:00`)
          : new Date(`${options.year + 1}-01-01T00:00:00+01:00`);
    request = request
      .gte("published_at", start.toISOString())
      .lt("published_at", end.toISOString());
  }

  const { data } = await request;
  return withAudioUrls((data ?? []).map((row) => toTestimony(row as Row)));
}

export async function listTestimonyYears(): Promise<number[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("testimonies")
    .select("published_at")
    .eq("status", "published")
    .not("published_at", "is", null)
    .limit(2000);

  const years = new Set<number>();
  for (const row of (data ?? []) as Row[]) {
    const date = new Date(String(row.published_at));
    if (!Number.isNaN(date.getTime())) {
      years.add(Number(formatInTimeZone(date, CHURCH_TIMEZONE, "yyyy")));
    }
  }

  return [...years].sort((a, b) => b - a);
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

  return withAudioUrls((data ?? []).map((row) => toTestimony(row as Row)));
}

export type MyTestimony = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  publishedAt: string | null;
  hasAudio: boolean;
  audioDurationSeconds: number | null;
};

export async function listMyTestimonies(userId: string): Promise<MyTestimony[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("testimonies")
    .select("id, title, status, created_at, published_at, audio_path, audio_duration_seconds")
    .eq("submitted_by", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  return ((data ?? []) as Row[]).map((row) => ({
    id: String(row.id),
    title: String(row.title),
    status: String(row.status),
    createdAt: String(row.created_at),
    publishedAt: (row.published_at as string | null) ?? null,
    hasAudio: Boolean(row.audio_path),
    audioDurationSeconds:
      row.audio_duration_seconds === null || row.audio_duration_seconds === undefined
        ? null
        : Number(row.audio_duration_seconds),
  }));
}
