"use client";

import { Check, Circle } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { toggleLessonComplete } from "@/app/(public)/courses/actions";

export function LessonComplete({
  lessonId,
  courseSlug,
  initialCompleted,
  signedIn,
}: {
  lessonId: string;
  courseSlug: string;
  initialCompleted: boolean;
  signedIn: boolean;
}) {
  const [completed, setCompleted] = useState(initialCompleted);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Link href="/login" className="inline-flex min-h-8 items-center gap-1.5 text-xs text-text-2 hover:text-text">
        <Circle aria-hidden="true" className="size-3.5" />
        Sign in to track progress
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        aria-pressed={completed}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await toggleLessonComplete(lessonId, courseSlug);
            if (!result.ok) setError(result.error ?? "Could not update progress.");
            else setCompleted(Boolean(result.completed));
          })
        }
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs ${
          completed
            ? "border-[color-mix(in_srgb,var(--success)_45%,transparent)] bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-success-ink"
            : "border-border-strong text-text-2 hover:bg-surface-2"
        }`}
      >
        {completed ? (
          <Check aria-hidden="true" className="size-3.5" />
        ) : (
          <Circle aria-hidden="true" className="size-3.5" />
        )}
        {completed ? "Completed" : "Mark complete"}
      </button>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
