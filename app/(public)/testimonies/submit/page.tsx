import type { Metadata } from "next";
import Link from "next/link";

import { AudioRecorder } from "@/components/testimonies/audio-recorder";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatListDate } from "@/lib/utils";
import { submitTestimonyAction } from "../actions";

export const metadata: Metadata = { title: "Share your testimony" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  content: "Write at least a sentence, or record an audio testimony.",
  consent: "Please give permission before submitting.",
  audio: "The audio recording could not be accepted. Record it again.",
  duration: "Keep the recording under 3 minutes.",
  save: "The testimony could not be saved.",
  config: "The database is not configured.",
};

export default async function SubmitTestimonyPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser("/testimonies/submit");
  const supabase = await createClient();

  const { data: mine } = supabase
    ? await supabase
        .from("testimonies")
        .select("id, title, status, created_at, published_at")
        .eq("submitted_by", user.id)
        .order("created_at", { ascending: false })
        .limit(20)
    : { data: [] };

  const { error } = await searchParams;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/testimonies" className="font-medium text-royal hover:underline">
          Testimonies
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Share your testimony</h1>
        <p className="mt-1 text-sm leading-relaxed text-text-2">
          Tell the church what God has done. You can write it, record it, or both. Nothing is
          published until a reviewer approves it, and you will see its status below.
        </p>
      </header>

      {error ? (
        <Notice tone="danger" title="Not submitted">
          <p>{ERRORS[error] ?? "Unknown error."}</p>
        </Notice>
      ) : null}

      <form action={submitTestimonyAction} className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" required maxLength={200} placeholder="e.g. God answered after eleven years" />
        </div>
        <div>
          <Label htmlFor="body">What happened? (optional if you record audio)</Label>
          <textarea
            id="body"
            name="body"
            rows={6}
            maxLength={8000}
            className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
          />
        </div>

        <AudioRecorder />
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
            I give the church permission to publish this testimony in the app and in church
            communications.
          </span>
        </label>
        <button
          type="submit"
          className="min-h-11 w-full rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Submit for approval
        </button>
      </form>

      {mine && mine.length > 0 ? (
        <section aria-labelledby="mine-heading" className="space-y-2">
          <h2 id="mine-heading" className="text-xs font-semibold uppercase tracking-[0.14em] text-text-2">
            My submissions
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {mine.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="min-w-0 flex-1 truncate text-sm text-text">{item.title}</span>
                <span className="text-xs capitalize text-text-2">{item.status.replace("_", " ")}</span>
                <span className="text-xs text-text-2">{formatListDate(item.created_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
