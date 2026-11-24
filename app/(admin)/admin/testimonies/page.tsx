import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listTestimoniesForReview } from "@/lib/services/testimonies";
import { decideTestimonyAction } from "./actions";

export const metadata: Metadata = { title: "Testimonies" };
export const dynamic = "force-dynamic";

export default async function AdminTestimoniesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  const allowed =
    access.permissions.has("testimony:review") || access.permissions.has("testimony:publish");

  if (!allowed) {
    return (
      <Notice tone="warning" title="You do not have access to testimonies">
        <p>Reviewing testimonies is limited to reviewers and church administrators.</p>
      </Notice>
    );
  }

  const [items, query] = await Promise.all([listTestimoniesForReview(), searchParams]);
  const canPublish = access.permissions.has("testimony:publish");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Testimonies</h1>
        <p className="mt-1 text-sm text-text-2">
          Nothing is public until you publish it. Consent is recorded against each submission.
        </p>
      </header>

      {query.done ? (
        <Notice tone="success" title="Decision recorded">
          <p>The testimony was {query.done === "publish" ? "published" : "rejected"}.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>Your role may not allow that action.</p>
        </Notice>
      ) : null}

      {items.length === 0 ? (
        <EmptyState title="Nothing waiting for review" description="New submissions appear here." />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="phase">{item.status}</Badge>
                {item.isAnonymous ? <Badge tone="neutral">anonymous</Badge> : null}
              </div>
              <h2 className="mt-1 text-sm font-semibold text-text">{item.title}</h2>
              <p className="mt-1 whitespace-pre-line text-sm text-text-2">{item.body}</p>
              <p className="mt-2 text-xs text-text-2">
                {item.isAnonymous ? "Anonymous" : (item.displayName ?? "Member")}
              </p>
              {canPublish ? (
                <div className="mt-3 flex gap-2">
                  <form action={decideTestimonyAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="decision" value="publish" />
                    <button
                      type="submit"
                      className="min-h-9 rounded-full bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
                    >
                      Approve &amp; publish
                    </button>
                  </form>
                  <form action={decideTestimonyAction}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="decision" value="reject" />
                    <button
                      type="submit"
                      className="min-h-9 rounded-full border border-border-strong px-3 text-xs text-text-2 hover:bg-surface-2"
                    >
                      Reject
                    </button>
                  </form>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
