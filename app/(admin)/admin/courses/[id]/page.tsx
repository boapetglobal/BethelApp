import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { createLessonAction } from "../lesson-actions";

export const metadata: Metadata = { title: "Course lessons" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  content: "A lesson needs a title and a body.",
  save: "The lesson could not be saved.",
};

export default async function AdminCourseLessonsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;
  if (!access.permissions.has("course:update")) {
    return (
      <Notice tone="warning" title="You cannot edit courses">
        <p>Your role is read-only for discipleship content.</p>
      </Notice>
    );
  }

  const { id } = await params;
  const query = await searchParams;

  const supabase = await createClient();
  if (!supabase) return null;

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, status, level")
    .eq("id", id)
    .maybeSingle();

  if (!course) notFound();

  const { data: lessons } = await supabase
    .from("course_lessons")
    .select("id, position, title, scripture_reference")
    .eq("course_id", id)
    .order("position", { ascending: true });

  const list = lessons ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/courses" className="font-medium text-royal hover:underline">
          Courses
        </Link>
      </nav>

      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={course.status === "published" ? "success" : "phase"}>{course.status}</Badge>
          <span className="text-xs text-text-2">{course.level}</span>
        </div>
        <h1 className="font-display text-3xl tracking-tight text-text">{course.title}</h1>
        <p className="text-sm text-text-2">{list.length} lessons</p>
      </header>

      {query.saved ? (
        <Notice tone="success" title="Lesson added">
          <p>It appears in the course immediately for members, if the course is published.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {list.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4 text-sm text-text-2">
          No lessons yet. Add the first below.
        </p>
      ) : (
        <ol className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {list.map((lesson) => (
            <li key={lesson.id} className="flex items-baseline gap-2 px-4 py-3">
              <span className="text-xs font-semibold tabular-nums text-text-2">{lesson.position}.</span>
              <span className="min-w-0 flex-1 text-sm text-text">{lesson.title}</span>
              {lesson.scripture_reference ? (
                <span className="text-xs text-royal">{lesson.scripture_reference}</span>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Add a lesson</h2>
        <form action={createLessonAction} className="mt-3 space-y-3">
          <input type="hidden" name="courseId" value={course.id} />
          <div>
            <Label htmlFor="title">Lesson title</Label>
            <Input id="title" name="title" required maxLength={200} />
          </div>
          <div>
            <Label htmlFor="scriptureReference">Scripture (optional)</Label>
            <Input id="scriptureReference" name="scriptureReference" />
          </div>
          <div>
            <Label htmlFor="body">Lesson body</Label>
            <textarea
              id="body"
              name="body"
              rows={8}
              required
              maxLength={20000}
              className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            Add lesson
          </button>
        </form>
      </section>
    </div>
  );
}
