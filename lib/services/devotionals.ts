import "server-only";

import type { ContentNode } from "@/lib/content/types";
import { documentText, excerptFromText } from "@/lib/content/types";
import { createClient } from "@/lib/supabase/server";
import { publicationInstant } from "@/lib/validation/devotional";
import type { DevotionalInput } from "@/lib/validation/devotional";
import { slugify } from "@/lib/validation/devotional";

export type Failure = { ok: false; error: string; code?: string };
export type Success<T> = { ok: true; data: T; warning?: string };
export type Result<T> = Success<T> | Failure;

export type DevotionalSummary = {
  id: string;
  slug: string;
  title: string;
  devotionalDate: string;
  excerpt: string | null;
  scriptureReference: string | null;
  categoryName: string | null;
  featuredImageUrl: string | null;
  audioUrl: string | null;
  status: "draft" | "scheduled" | "published" | "archived";
  publishedAt: string | null;
  scheduledFor: string | null;
};

export type DevotionalDetail = DevotionalSummary & {
  categoryId: string | null;
  contentJson: ContentNode;
  scriptureText: string | null;
  reflection: string | null;
  prayer: string | null;
  application: string | null;
  authorName: string | null;
  updatedAt: string;
};

type Row = Record<string, unknown>;

const SELECT = `
  id, slug, title, devotional_date, excerpt, scripture_reference, category_id, featured_image_url,
  audio_url, status, published_at, scheduled_for, content_json, scripture_text,
  reflection, prayer, application, author_name, updated_at,
  devotional_categories ( name )
`;

function isMissingSchema(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    (error.message ?? "").includes("Could not find the table")
  );
}

function fail(error: { code?: string; message?: string } | null): Failure {
  if (isMissingSchema(error)) {
    return {
      ok: false,
      code: "not-migrated",
      error:
        "The database schema has not been applied yet. Run the migrations, then reload.",
    };
  }
  return {
    ok: false,
    code: error?.code,
    error: "The content could not be loaded. Please try again.",
  };
}

type CategoryRelation = { name?: string } | Array<{ name?: string }> | null;

function toSummary(row: Row): DevotionalSummary {
  const relation = row.devotional_categories as CategoryRelation;
  const category = Array.isArray(relation) ? relation[0] : relation;

  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    devotionalDate: String(row.devotional_date),
    excerpt: (row.excerpt as string | null) ?? null,
    scriptureReference: (row.scripture_reference as string | null) ?? null,
    categoryName: category?.name ?? null,
    featuredImageUrl: (row.featured_image_url as string | null) ?? null,
    audioUrl: (row.audio_url as string | null) ?? null,
    status: row.status as DevotionalSummary["status"],
    publishedAt: (row.published_at as string | null) ?? null,
    scheduledFor: (row.scheduled_for as string | null) ?? null,
  };
}

function toDetail(row: Row): DevotionalDetail {
  return {
    ...toSummary(row),
    categoryId: (row.category_id as string | null) ?? null,
    contentJson: (row.content_json as ContentNode) ?? { type: "doc", content: [] },
    scriptureText: (row.scripture_text as string | null) ?? null,
    reflection: (row.reflection as string | null) ?? null,
    prayer: (row.prayer as string | null) ?? null,
    application: (row.application as string | null) ?? null,
    authorName: (row.author_name as string | null) ?? null,
    updatedAt: String(row.updated_at),
  };
}

export async function getPublishedByDate(date: string): Promise<Result<DevotionalDetail | null>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const { data, error } = await supabase
    .from("devotionals")
    .select(SELECT)
    .eq("devotional_date", date)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return fail(error);
  return { ok: true, data: data ? toDetail(data as Row) : null };
}

export async function listPublished(options: {
  query?: string;
  month?: number;
  year?: number;
  limit?: number;
  offset?: number;
} = {}): Promise<Result<{ items: DevotionalSummary[]; total: number }>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const limit = Math.min(Math.max(options.limit ?? 12, 1), 50);
  const offset = Math.max(options.offset ?? 0, 0);

  let query = supabase
    .from("devotionals")
    .select(SELECT, { count: "exact" })
    .eq("status", "published")
    .is("deleted_at", null)
    .order("devotional_date", { ascending: false })
    .range(offset, offset + limit - 1);

  if (options.year) {
    const month = options.month ?? 12;
    const startMonth = options.month ?? 1;
    const start = `${options.year}-${String(startMonth).padStart(2, "0")}-01`;
    const end =
      options.month === undefined
        ? `${options.year}-12-31`
        : new Date(Date.UTC(options.year, month, 0)).toISOString().slice(0, 10);
    query = query.gte("devotional_date", start).lte("devotional_date", end);
  }

  if (options.query?.trim()) {
    query = query.textSearch("search_vector", options.query.trim(), {
      type: "websearch",
      config: "english",
    });
  }

  const { data, error, count } = await query;
  if (error) return fail(error);

  return {
    ok: true,
    data: { items: (data ?? []).map((row) => toSummary(row as Row)), total: count ?? 0 },
  };
}

export async function getNeighbourDates(
  date: string,
): Promise<{ previous: string | null; next: string | null }> {
  const supabase = await createClient();
  if (!supabase) return { previous: null, next: null };

  const [previous, next] = await Promise.all([
    supabase
      .from("devotionals")
      .select("devotional_date")
      .eq("status", "published")
      .is("deleted_at", null)
      .lt("devotional_date", date)
      .order("devotional_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("devotionals")
      .select("devotional_date")
      .eq("status", "published")
      .is("deleted_at", null)
      .gt("devotional_date", date)
      .order("devotional_date", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    previous: (previous.data?.devotional_date as string | undefined) ?? null,
    next: (next.data?.devotional_date as string | undefined) ?? null,
  };
}

export async function listForAdmin(status?: string): Promise<Result<DevotionalSummary[]>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  let query = supabase
    .from("devotionals")
    .select(SELECT)
    .is("deleted_at", null)
    .order("devotional_date", { ascending: false })
    .limit(60);

  if (status && status !== "all") query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return fail(error);
  return { ok: true, data: (data ?? []).map((row) => toSummary(row as Row)) };
}

export async function getForAdmin(id: string): Promise<Result<DevotionalDetail | null>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const { data, error } = await supabase
    .from("devotionals")
    .select(SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) return fail(error);
  return { ok: true, data: data ? toDetail(data as Row) : null };
}

function payloadFrom(input: DevotionalInput, actorId: string) {
  const text = documentText(input.contentJson as ContentNode);
  return {
    title: input.title,
    devotional_date: input.devotionalDate,
    category_id: input.categoryId ?? null,
    scripture_reference: input.scriptureReference || null,
    scripture_text: input.scriptureText || null,
    excerpt: input.excerpt || excerptFromText(text),
    content_json: input.contentJson,
    content_text: text,
    reflection: input.reflection || null,
    prayer: input.prayer || null,
    application: input.application || null,
    author_name: input.authorName || null,
    featured_image_url: input.featuredImageUrl || null,
    audio_url: input.audioUrl || null,
    updated_by: actorId,
  };
}

async function recordRevision(
  devotionalId: string,
  input: DevotionalInput,
  actorId: string,
): Promise<string | undefined> {
  const supabase = await createClient();
  if (!supabase) return undefined;

  const { error } = await supabase.from("devotional_revisions").insert({
    devotional_id: devotionalId,
    title: input.title,
    excerpt: input.excerpt || null,
    content_json: input.contentJson,
    created_by: actorId,
  });

  return error ? "Saved, but the revision history entry failed." : undefined;
}

export async function saveDevotional(
  input: DevotionalInput,
  actor: { id: string },
  existingId?: string,
): Promise<Result<{ id: string; slug: string }>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const payload = payloadFrom(input, actor.id);

  if (existingId) {
    const { error } = await supabase
      .from("devotionals")
      .update(payload)
      .eq("id", existingId);

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: "Another devotional already uses that date." };
      }
      return fail(error);
    }

    const warning = await recordRevision(existingId, input, actor.id);
    const { data } = await supabase
      .from("devotionals")
      .select("slug")
      .eq("id", existingId)
      .maybeSingle();

    return { ok: true, data: { id: existingId, slug: String(data?.slug ?? "") }, warning };
  }

  const slug = `${input.devotionalDate}-${slugify(input.title)}`;
  const { data, error } = await supabase
    .from("devotionals")
    .insert({ ...payload, slug, created_by: actor.id })
    .select("id, slug")
    .single();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "A devotional already exists for that date." };
    }
    return fail(error);
  }

  const warning = await recordRevision(String(data.id), input, actor.id);
  return { ok: true, data: { id: String(data.id), slug: String(data.slug) }, warning };
}

export type PublishAction = "publish" | "schedule" | "archive" | "draft";

export async function setDevotionalStatus(
  id: string,
  action: PublishAction,
  actor: { id: string },
  schedule?: { date: string; time: string },
): Promise<Result<{ status: string; scheduledFor?: string }>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const now = new Date();
  const patch: Record<string, unknown> = { updated_by: actor.id };

  if (action === "publish") {
    patch.status = "published";
    // published_at is filled by the database clock (trigger 0005), so public
    // visibility never depends on the application server's time.
    patch.published_at = null;
    patch.scheduled_for = null;
  } else if (action === "archive") {
    patch.status = "archived";
  } else if (action === "draft") {
    patch.status = "draft";
    patch.scheduled_for = null;
  } else {
    if (!schedule) return { ok: false, error: "Choose a publication date and time." };
    const instant = publicationInstant(schedule.date, schedule.time);
    if (instant.getTime() <= now.getTime()) {
      return { ok: false, error: "That time has already passed. Publish now instead." };
    }
    patch.status = "scheduled";
    patch.scheduled_for = instant.toISOString();
  }

  const { error } = await supabase.from("devotionals").update(patch).eq("id", id);
  if (error) return fail(error);

  await supabase.rpc("record_audit", {
    action: `devotional.${action}`,
    entity_type: "devotional",
    entity_id: id,
    diff: { status: patch.status },
  });

  return {
    ok: true,
    data: {
      status: String(patch.status),
      scheduledFor: patch.scheduled_for as string | undefined,
    },
  };
}

export async function listCategories(): Promise<Array<{ id: string; name: string }>> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("devotional_categories")
    .select("id, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }));
}

export async function isBookmarked(
  devotionalId: string,
  userId: string | null,
): Promise<boolean> {
  if (!userId) return false;
  const supabase = await createClient();
  if (!supabase) return false;

  const { data } = await supabase
    .from("devotional_bookmarks")
    .select("devotional_id")
    .eq("devotional_id", devotionalId)
    .eq("user_id", userId)
    .maybeSingle();

  return Boolean(data);
}

export async function toggleBookmark(
  devotionalId: string,
): Promise<Result<{ bookmarked: boolean }>> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, code: "unauthenticated", error: "Sign in to save devotionals." };

  const { data: existing } = await supabase
    .from("devotional_bookmarks")
    .select("devotional_id")
    .eq("devotional_id", devotionalId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("devotional_bookmarks")
      .delete()
      .eq("devotional_id", devotionalId)
      .eq("user_id", user.id);
    if (error) return fail(error);
    return { ok: true, data: { bookmarked: false } };
  }

  const { error } = await supabase
    .from("devotional_bookmarks")
    .insert({ devotional_id: devotionalId, user_id: user.id });
  if (error) return fail(error);
  return { ok: true, data: { bookmarked: true } };
}
