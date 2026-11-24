import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/**
 * Exports everything the member owns as JSON. RLS scopes every query, so this
 * cannot return another person's rows even if the user id were tampered with.
 * Church prayer requests and testimonies are included as submitted, because the
 * member is entitled to know what they sent us.
 */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to export your data." }, { status: 401 });
  }

  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Not configured." }, { status: 500 });
  }

  const uid = user.id;
  const [
    profile,
    preferences,
    journal,
    requests,
    testimonies,
    notes,
    highlights,
    bibleBookmarks,
    history,
    lessonProgress,
    mediaProgress,
    devotionalBookmarks,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    supabase.from("user_preferences").select("*").eq("user_id", uid).maybeSingle(),
    supabase.from("personal_prayer_entries").select("*").eq("user_id", uid),
    supabase.from("church_prayer_requests").select("*").eq("submitted_by", uid),
    supabase.from("testimonies").select("*").eq("submitted_by", uid),
    supabase.from("bible_notes").select("*").eq("user_id", uid),
    supabase.from("bible_highlights").select("*").eq("user_id", uid),
    supabase.from("bible_bookmarks").select("*").eq("user_id", uid),
    supabase.from("bible_reading_history").select("*").eq("user_id", uid),
    supabase.from("user_lesson_progress").select("*").eq("user_id", uid),
    supabase.from("media_progress").select("*").eq("user_id", uid),
    supabase.from("devotional_bookmarks").select("*").eq("user_id", uid),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    account: { id: uid, email: user.email, display_name: user.displayName },
    profile: profile.data,
    preferences: preferences.data,
    personal_prayer_journal: journal.data ?? [],
    church_prayer_requests: requests.data ?? [],
    testimonies: testimonies.data ?? [],
    bible_notes: notes.data ?? [],
    bible_highlights: highlights.data ?? [],
    bible_bookmarks: bibleBookmarks.data ?? [],
    bible_reading_history: history.data ?? [],
    lesson_progress: lessonProgress.data ?? [],
    media_progress: mediaProgress.data ?? [],
    devotional_bookmarks: devotionalBookmarks.data ?? [],
  };

  const filename = `bethel-export-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
