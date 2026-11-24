"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function createLessonAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok" || !access.permissions.has("course:update")) {
    redirect("/admin/courses?error=denied");
  }

  const courseId = String(formData.get("courseId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (!courseId) redirect("/admin/courses?error=invalid");
  if (title.length < 2 || body.length < 1) redirect(`/admin/courses/${courseId}?error=content`);

  const supabase = await createClient();
  if (!supabase) redirect("/admin/courses?error=config");

  // Append after the current last lesson.
  const { data: last } = await supabase
    .from("course_lessons")
    .select("position")
    .eq("course_id", courseId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const position = (last?.position ? Number(last.position) : 0) + 1;

  const { error } = await supabase.from("course_lessons").insert({
    course_id: courseId,
    position,
    title,
    body,
    scripture_reference: String(formData.get("scriptureReference") ?? "").trim() || null,
  });

  if (error) redirect(`/admin/courses/${courseId}?error=save`);

  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/courses");
  redirect(`/admin/courses/${courseId}?saved=lesson`);
}
