import type { Metadata } from "next";
import Link from "next/link";

import { TestimonyFilters } from "@/components/testimonies/testimony-filters";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { listPublishedTestimonies, listTestimonyYears } from "@/lib/services/testimonies";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Testimonies" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  content: "A testimony needs a title and at least a sentence.",
  consent: "Please give permission before submitting.",
  save: "The testimony could not be saved.",
  config: "The database is not configured.",
};

function durationLabel(seconds: number | null) {
  if (!seconds) return "";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export default async function TestimoniesPage({
  searchParams,
}: {
  searchParams: Promise<{
    submitted?: string;
    error?: string;
    year?: string;
    month?: string;
  }>;
}) {
  const params = await searchParams;

  const parsedYear = Number(params.year);
  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : undefined;
  const parsedMonth = Number(params.month);
  const month =
    year && Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : undefined;

  const [items, years, user] = await Promise.all([
    listPublishedTestimonies({ year, month }),
    listTestimonyYears(),
    getCurrentUser(),
  ]);

  const yearOptions = [...new Set([...(year ? [year] : []), ...years])].sort((a, b) => b - a);
  const filtered = Boolean(year);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl tracking-tight text-text">Testimonies</h1>
          <Link
            href={user ? "/testimonies/submit" : "/login?next=%2Ftestimonies%2Fsubmit"}
            className="text-xs font-medium text-royal hover:underline"
          >
            Share yours
          </Link>
        </div>
        <p className="text-sm text-text-2">
          What God has done among us — published only with the writer&apos;s permission, after review.
        </p>
      </header>

      {params.submitted ? (
        <Notice tone="success" title="Thank you">
          <p>Your testimony has been sent for review.</p>
        </Notice>
      ) : null}
      {params.error ? (
        <Notice tone="danger" title="Not submitted">
          <p>{ERRORS[params.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {yearOptions.length > 0 ? (
          <TestimonyFilters years={yearOptions} year={year} month={month} />
        ) : (
          <span />
        )}
        <span className="text-xs tabular-nums text-text-2">
          {items.length} {items.length === 1 ? "testimony" : "testimonies"}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4 text-sm text-text-2">
          {filtered
            ? "No testimonies were published in that period."
            : "No testimonies have been published yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <h2 className="text-base font-semibold text-text">{item.title}</h2>
              {item.audioUrl ? (
                <audio
                  controls
                  preload="metadata"
                  src={item.audioUrl}
                  className="mt-2 w-full"
                />
              ) : item.audioPath ? (
                <p className="mt-2 text-xs text-text-2">The audio recording is unavailable.</p>
              ) : null}
              {item.body ? (
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-text-2">
                  {item.body}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-text-2">
                {item.isAnonymous ? "Anonymous" : (item.displayName ?? "Member")}
                {item.audioPath
                  ? ` · audio${item.audioDurationSeconds ? ` · ${durationLabel(item.audioDurationSeconds)}` : ""}`
                  : ""}
                {item.publishedAt ? ` · ${formatLongDate(item.publishedAt)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
