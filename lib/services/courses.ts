import "server-only";

import { createClient } from "@/lib/supabase/server";

export type Course = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  level: "foundation" | "growing" | "leadership";
  status: string;
  lessonCount: number;
};

export type Lesson = {
  id: string;
  position: number;
  title: string;
  body: string;
  scriptureReference: string | null;
};

type Row = Record<string, unknown>;

function toCourse(row: Row): Course {
  const lessons = row.course_lessons as Array<{ id: string }> | undefined;
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: (row.description as string | null) ?? null,
    level: (row.level as Course["level"]) ?? "foundation",
    status: String(row.status),
    lessonCount: Array.isArray(lessons) ? lessons.length : 0,
  };
}

export async function listCourses(): Promise<Course[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("courses")
    .select("id, slug, title, description, level, status, course_lessons ( id )")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((row) => toCourse(row as Row));
}

export async function getCourse(
  slug: string,
): Promise<{ course: Course; lessons: Lesson[] } | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("courses")
    .select("id, slug, title, description, level, status, course_lessons ( id, position, title, body, scripture_reference )")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!data) return null;

  const lessons = ((data.course_lessons ?? []) as Array<Row>)
    .map((row) => ({
      id: String(row.id),
      position: Number(row.position),
      title: String(row.title),
      body: String(row.body),
      scriptureReference: (row.scripture_reference as string | null) ?? null,
    }))
    .sort((a, b) => a.position - b.position);

  return { course: toCourse(data as Row), lessons };
}

export async function listAdminCourses(): Promise<Course[]> {
  const supabase = await createClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("courses")
    .select("id, slug, title, description, level, status, course_lessons ( id )")
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((row) => toCourse(row as Row));
}

export async function getCompletedLessons(
  courseId: string,
  userId: string | null,
): Promise<Set<string>> {
  if (!userId) return new Set();
  const supabase = await createClient();
  if (!supabase) return new Set();

  const { data: lessons } = await supabase
    .from("course_lessons")
    .select("id")
    .eq("course_id", courseId);

  const ids = (lessons ?? []).map((l) => String(l.id));
  if (ids.length === 0) return new Set();

  const { data } = await supabase
    .from("user_lesson_progress")
    .select("lesson_id")
    .eq("user_id", userId)
    .in("lesson_id", ids);

  return new Set((data ?? []).map((row) => String(row.lesson_id)));
}
