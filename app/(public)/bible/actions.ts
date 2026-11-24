"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type VerseRef = {
  versionId: string;
  bookId: string;
  chapter: number;
  verse: number;
};

export type ActionResult =
  | { ok: true; highlighted?: boolean; bookmarked?: boolean }
  | { ok: false; error: string; code?: "unauthenticated" | "not-configured" };

async function context() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null };
  const user = await getCurrentUser();
  return { supabase, user };
}

export async function toggleHighlight(ref: VerseRef, color = "gold"): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };
  if (!user) return { ok: false, code: "unauthenticated", error: "Sign in to highlight verses." };

  const match = {
    user_id: user.id,
    version_id: ref.versionId,
    book_id: ref.bookId,
    chapter: ref.chapter,
    verse: ref.verse,
  };

  const { data: existing } = await supabase
    .from("bible_highlights")
    .select("id")
    .match(match)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("bible_highlights").delete().match(match);
    if (error) return { ok: false, error: "Could not remove the highlight." };
    revalidatePath("/bible");
    return { ok: true, highlighted: false };
  }

  const { error } = await supabase.from("bible_highlights").insert({ ...match, color: ["gold", "green", "blue", "rose"].includes(color) ? color : "gold" });
  if (error) return { ok: false, error: "Could not save the highlight." };
  revalidatePath("/bible");
  return { ok: true, highlighted: true };
}

export async function toggleVerseBookmark(ref: VerseRef): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };
  if (!user) return { ok: false, code: "unauthenticated", error: "Sign in to bookmark verses." };

  const match = {
    user_id: user.id,
    version_id: ref.versionId,
    book_id: ref.bookId,
    chapter: ref.chapter,
    verse: ref.verse,
  };

  const { data: existing } = await supabase
    .from("bible_bookmarks")
    .select("id")
    .match(match)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("bible_bookmarks").delete().match(match);
    if (error) return { ok: false, error: "Could not remove the bookmark." };
    revalidatePath("/bible");
    return { ok: true, bookmarked: false };
  }

  const { error } = await supabase.from("bible_bookmarks").insert(match);
  if (error) return { ok: false, error: "Could not save the bookmark." };
  revalidatePath("/bible");
  return { ok: true, bookmarked: true };
}

export async function saveVerseNote(ref: VerseRef, body: string): Promise<ActionResult> {
  const { supabase, user } = await context();
  if (!supabase) return { ok: false, code: "not-configured", error: "Not configured." };
  if (!user) return { ok: false, code: "unauthenticated", error: "Sign in to keep notes." };

  const trimmed = body.trim().slice(0, 4000);
  if (trimmed.length === 0) return { ok: false, error: "Write something first." };

  const { error } = await supabase.from("bible_notes").upsert(
    {
      user_id: user.id,
      version_id: ref.versionId,
      book_id: ref.bookId,
      chapter: ref.chapter,
      verse: ref.verse,
      body: trimmed,
    },
    { onConflict: "user_id,version_id,book_id,chapter,verse" },
  );

  if (error) return { ok: false, error: "Could not save the note." };
  revalidatePath("/bible");
  return { ok: true };
}
