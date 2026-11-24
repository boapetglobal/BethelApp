import type { Metadata } from "next";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { listPublishedTestimonies } from "@/lib/services/testimonies";
import { formatLongDate } from "@/lib/utils";
import { submitTestimonyAction } from "./actions";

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
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Testimonies</h1>
        <p className="mt-1 text-sm text-text-2">
          What God has done among us. Published only with the writer&apos;s permission and after review.
        </p>
      </header>

      {query.submitted ? (
        <Notice tone="success" title="Thank you">
          <p>Your testimony has been sent for review. It appears here once approved.</p>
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
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-text-2">{item.body}</p>
              <p className="mt-2 text-xs text-text-2">
                {item.isAnonymous ? "Anonymous" : (item.displayName ?? "Member")}
                {item.publishedAt ? ` · ${formatLongDate(item.publishedAt)}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold tracking-tight text-text">Share yours</h2>
        {!user ? (
          <p className="mt-2 text-sm text-text-2">
            <a href="/login" className="font-medium text-royal hover:underline">
              Sign in
            </a>{" "}
            to share a testimony.
          </p>
        ) : (
          <form action={submitTestimonyAction} className="mt-3 space-y-3">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required maxLength={200} />
            </div>
            <div>
              <Label htmlFor="body">What happened?</Label>
              <textarea
                id="body"
                name="body"
                rows={5}
                required
                maxLength={8000}
                className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <Label htmlFor="displayName">Name to show (optional)</Label>
              <Input id="displayName" name="displayName" defaultValue={user.displayName} maxLength={120} />
            </div>
            <label className="flex items-start gap-2 text-sm text-text">
              <input type="checkbox" name="isAnonymous" className="mt-1" />
              <span>Publish anonymously</span>
            </label>
            <label className="flex items-start gap-2 text-sm text-text">
              <input type="checkbox" name="consent" required className="mt-1" />
              <span>
                I give the church permission to publish this testimony, in the app and in church
                communications.
              </span>
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Submit for review
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
