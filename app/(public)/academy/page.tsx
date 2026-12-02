import type { Metadata } from "next";
import Link from "next/link";
import { GraduationCap, ClipboardCheck, Trophy, Library } from "lucide-react";

export const metadata: Metadata = { title: "Academy" };
export const revalidate = 600;

export default function AcademyPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Academy</h1>
        <p className="mt-1 text-sm text-text-2">
          Structured teaching for new believers, growing disciples and leaders.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/courses"
          className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <GraduationCap aria-hidden="true" className="size-5 text-royal" />
          <p className="mt-2 text-sm font-medium text-text">Courses</p>
          <p className="text-[0.7rem] text-text-2">Lessons and progress</p>
        </Link>

        <Link
          href="/courses"
          className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
        >
          <Library aria-hidden="true" className="size-5 text-royal" />
          <p className="mt-2 text-sm font-medium text-text">My learning</p>
          <p className="text-[0.7rem] text-text-2">Continue where you stopped</p>
        </Link>

        <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4">
          <ClipboardCheck aria-hidden="true" className="size-5 text-text-2" />
          <p className="mt-2 text-sm font-medium text-text">Admission</p>
          <p className="text-[0.7rem] text-text-2">Enrolment opens with the next intake</p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4">
          <Trophy aria-hidden="true" className="size-5 text-text-2" />
          <p className="mt-2 text-sm font-medium text-text">Certificates</p>
          <p className="text-[0.7rem] text-text-2">Issued on course completion</p>
        </div>
      </div>

      <p className="text-xs text-text-2">
        Admission and certificates are being prepared; courses are available now.
      </p>
    </div>
  );
}
