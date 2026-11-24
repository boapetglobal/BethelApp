"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function toggleLessonComplete(
  lessonId: string,
  courseSlug: string,
): Promise<{ ok: boolean; completed?: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to track your progress." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Not configured." };

  const { data: existing } = await supabase
    .from("user_lesson_progress")
    .select("lesson_id")
    .eq("user_id", user.id)
    .eq("lesson_id", lessonId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("user_lesson_progress")
      .delete()
      .eq("user_id", user.id)
      .eq("lesson_id", lessonId);
    if (error) return { ok: false, error: "Could not update progress." };
    revalidatePath(`/courses/${courseSlug}`);
    return { ok: true, completed: false };
  }

  const { error } = await supabase
    .from("user_lesson_progress")
    .insert({ user_id: user.id, lesson_id: lessonId });
  if (error) return { ok: false, error: "Could not update progress." };

  revalidatePath(`/courses/${courseSlug}`);
  return { ok: true, completed: true };
}
