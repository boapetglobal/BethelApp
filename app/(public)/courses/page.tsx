import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listCourses } from "@/lib/services/courses";

export const metadata: Metadata = { title: "Courses" };
export const revalidate = 600;

const LEVELS: Record<string, string> = {
  foundation: "Foundation",
  growing: "Growing",
  leadership: "Leadership",
};

export default async function CoursesPage() {
  const courses = await listCourses();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Discipleship</h1>
        <p className="mt-1 text-sm text-text-2">
          Short courses for new believers and growing disciples.
        </p>
      </header>

      {courses.length === 0 ? (
        <EmptyState
          icon={<GraduationCap aria-hidden="true" className="size-5" />}
          title="No courses published yet"
          description="Courses appear here once the church publishes them."
        />
      ) : (
        <ul className="space-y-3">
          {courses.map((course) => (
            <li key={course.id}>
              <Link
                href={`/courses/${course.slug}`}
                className="block rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{LEVELS[course.level] ?? course.level}</Badge>
                  <span className="text-xs text-text-2">
                    {course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}
                  </span>
                </div>
                <p className="mt-1 text-base font-semibold text-text">{course.title}</p>
                {course.description ? (
                  <p className="mt-1 line-clamp-2 text-sm text-text-2">{course.description}</p>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
