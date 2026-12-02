import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminCourses } from "@/lib/services/courses";
import { createCourseAction, publishCourseAction } from "./actions";

export const metadata: Metadata = { title: "Courses" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that action.",
  title: "Give the course a title.",
  save: "The course could not be saved.",
  config: "The database is not configured.",
};

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("course:update") && !access.permissions.has("course:create")) {
    return (
      <Notice tone="warning" title="You do not have access to courses">
        <p>Discipleship content is managed by the discipleship and church admin roles.</p>
      </Notice>
    );
  }

  const [courses, query] = await Promise.all([listAdminCourses(), searchParams]);
  const canCreate = access.permissions.has("course:create");
  const canPublish = access.permissions.has("course:publish");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Courses</h1>
        <p className="mt-1 text-sm text-text-2">
          Create the course, then add lessons. Only published courses appear in the app.
        </p>
      </header>

      {query.saved ? (
        <Notice tone="success" title="Saved">
          <p>The course list was updated.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {canCreate ? (
        <details className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium text-text">New course</summary>
          <form action={createCourseAction} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="level">Level</Label>
              <select
                id="level"
                name="level"
                className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
              >
                <option value="foundation">Foundation</option>
                <option value="growing">Growing</option>
                <option value="leadership">Leadership</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={8000}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Save draft
              </button>
            </div>
          </form>
        </details>
      ) : null}

      {courses.length === 0 ? (
        <EmptyState title="No courses yet" description="Create one above. Lessons are added next." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {courses.map((course) => (
            <li key={course.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/courses/${course.id}`}
                  className="text-sm font-medium text-text hover:text-royal-ink"
                >
                  {course.title}
                </Link>
                <p className="text-xs text-text-2">
                  {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"} · {course.level}
                </p>
              </div>
              <Badge tone={course.status === "published" ? "success" : "phase"}>{course.status}</Badge>
              {canPublish && course.status !== "published" ? (
                <form action={publishCourseAction}>
                  <input type="hidden" name="id" value={course.id} />
                  <button
                    type="submit"
                    className="min-h-9 rounded-full border border-border-strong px-3 text-xs text-text hover:bg-surface-2"
                  >
                    Publish
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-text-2">
        Lesson authoring UI is the next slice; lessons can be added to the table meanwhile.
      </p>
    </div>
  );
}
