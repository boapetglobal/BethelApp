import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LessonComplete } from "@/components/courses/lesson-complete";
import { getCurrentUser } from "@/lib/auth/session";
import { getCompletedLessons, getCourse } from "@/lib/services/courses";

export const revalidate = 600;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCourse(slug);
  return { title: data ? data.course.title : "Course" };
}

export default async function CoursePage({ params }: { params: Params }) {
  const { slug } = await params;
  const data = await getCourse(slug);
  if (!data) notFound();

  const { course, lessons } = data;

  const user = await getCurrentUser();
  const completed = await getCompletedLessons(course.id, user?.id ?? null);

  return (
    <article className="space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/courses" className="font-medium text-royal hover:underline">
          Discipleship
        </Link>
      </nav>

      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">{course.level}</p>
        <h1 className="font-display text-3xl leading-tight tracking-tight text-text">{course.title}</h1>
        {course.description ? (
          <p className="text-sm leading-relaxed text-text-2">{course.description}</p>
        ) : null}
      </header>

      {lessons.length > 0 ? (
        <p className="text-sm text-text-2">
          {completed.size} of {lessons.length} complete
        </p>
      ) : null}

      {lessons.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4 text-sm text-text-2">
          Lessons for this course have not been added yet.
        </p>
      ) : (
        <ol className="space-y-4">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-semibold tabular-nums text-text-2">{lesson.position}.</span>
                <h2 className="text-base font-semibold text-text">{lesson.title}</h2>
              </div>
              {lesson.scriptureReference ? (
                <p className="mt-0.5 text-sm text-royal">{lesson.scriptureReference}</p>
              ) : null}
              <div className="reading mt-2 whitespace-pre-line">{lesson.body}</div>
              <div className="mt-3">
                <LessonComplete
                  lessonId={lesson.id}
                  courseSlug={course.slug}
                  initialCompleted={completed.has(lesson.id)}
                  signedIn={Boolean(user)}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      <p className="border-t border-border pt-4 text-xs text-text-2">
        Progress tracking and quizzes arrive with the member features in Phase 8.
      </p>
    </article>
  );
}
