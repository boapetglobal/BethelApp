import type { Metadata } from "next";
import { Heart } from "lucide-react";

import { JournalForm, PrayerRequestForm } from "@/components/prayer/prayer-forms";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatListDate } from "@/lib/utils";
import { markAnswered } from "@/app/(public)/prayer/actions";

export const metadata: Metadata = { title: "Prayer" };
export const dynamic = "force-dynamic";

export default async function PrayerPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();

  const { data: categories } = supabase
    ? await supabase.from("prayer_categories").select("id, name").order("sort_order")
    : { data: [] };

  const { data: entries } = supabase && user
    ? await supabase
        .from("personal_prayer_entries")
        .select("id, title, body, prayed_at, answered_at, is_archived")
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .order("prayed_at", { ascending: false })
        .limit(20)
    : { data: [] };

  const { data: myRequests } = supabase && user
    ? await supabase
        .from("church_prayer_requests")
        .select("id, title, status, created_at")
        .eq("submitted_by", user.id)
        .order("created_at", { ascending: false })
        .limit(10)
    : { data: [] };

  return (
    <div className="space-y-7">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Prayer</h1>
        <p className="mt-1 text-sm text-text-2">
          A private journal, and a confidential way to ask the church to pray with you.
        </p>
      </header>

      <section aria-labelledby="journal-heading" className="space-y-3">
        <h2 id="journal-heading" className="text-lg font-semibold tracking-tight text-text">
          Your prayer journal
        </h2>

        {!user ? (
          <Notice tone="info" title="Sign in to keep a journal">
            <p>
              Your journal belongs to you alone — administrators cannot read it. The request form
              below works without an account.
            </p>
          </Notice>
        ) : (
          <>
            <JournalForm categories={(categories ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }))} />

            {!entries || entries.length === 0 ? (
              <EmptyState
                compact
                icon={<Heart aria-hidden="true" className="size-5" />}
                title="Nothing in your journal yet"
                description="Add the first thing you are praying about. It stays private."
              />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
                {entries.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text">{entry.title}</p>
                      {entry.body ? (
                        <p className="mt-0.5 line-clamp-2 text-sm text-text-2">{entry.body}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-text-2">
                        {formatListDate(entry.prayed_at)}
                      </p>
                    </div>
                    {entry.answered_at ? (
                      <Badge tone="success">Answered</Badge>
                    ) : (
                      <form action={markAnswered}>
                        <input type="hidden" name="id" value={entry.id} />
                        <button
                          type="submit"
                          className="min-h-8 rounded-full border border-border-strong px-3 text-xs text-text-2 hover:bg-surface-2"
                        >
                          Mark answered
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <section aria-labelledby="request-heading" className="space-y-3">
        <h2 id="request-heading" className="text-lg font-semibold tracking-tight text-text">
          Ask the church to pray
        </h2>
        <p className="text-sm text-text-2">
          Your request goes to the prayer team. Confidential requests are never published.
        </p>

        <PrayerRequestForm
          categories={(categories ?? []).map((row) => ({ id: String(row.id), name: String(row.name) }))}
        />

        {myRequests && myRequests.length > 0 ? (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {myRequests.map((request) => (
              <li key={request.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-text">{request.title}</p>
                  <p className="text-xs text-text-2">{formatListDate(request.created_at)}</p>
                </div>
                <Badge tone="neutral">{request.status}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
