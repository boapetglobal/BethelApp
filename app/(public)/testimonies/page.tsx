import type { Metadata } from "next";
import Link from "next/link";

import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { listPublishedTestimonies } from "@/lib/services/testimonies";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Testimonies" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  content: "A testimony needs a title and at least a sentence.",
  consent: "Please give permission before submitting.",
  save: "The testimony could not be saved.",
  config: "The database is not configured.",
};

export default async function TestimoniesPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const [items, query, user] = await Promise.all([
    listPublishedTestimonies(),
    searchParams,
    getCurrentUser(),
  ]);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Testimonies</h1>
        <p className="mt-1 text-sm text-text-2">
          What God has done among us — published only with the writer&apos;s permission, after review.
        </p>
      </header>

      <Link
        href={user ? "/testimonies/submit" : "/login?next=%2Ftestimonies%2Fsubmit"}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
      >
        Share my testimony
      </Link>
      <p className="text-center text-xs text-text-2">
        Reviewed by the church before it appears here.
      </p>

      {query.submitted ? (
        <Notice tone="success" title="Thank you">
          <p>Your testimony has been sent for review.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="Not submitted">
          <p>{ERRORS[query.error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      {items.length === 0 ? (
        <p className="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface p-4 text-sm text-text-2">
          No testimonies have been published yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <h2 className="text-base font-semibold text-text">{item.title}</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-text-2">
                {item.body}
              </p>
              <p className="mt-2 text-xs text-text-2">
                {item.isAnonymous ? "Anonymous" : (item.displayName ?? "Member")}
                {item.publishedAt ? ` · ${formatLongDate(item.publishedAt)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
