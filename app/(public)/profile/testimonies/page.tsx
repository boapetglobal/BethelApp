import type { Metadata } from "next";
import Link from "next/link";
import { Quote } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { listMyTestimonies } from "@/lib/services/testimonies";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "My testimonies" };
export const dynamic = "force-dynamic";

function StatusBadge({ status }: { status: string }) {
  if (status === "published") return <Badge tone="success">Published</Badge>;
  if (status === "approved") return <Badge tone="royal">Approved</Badge>;
  if (status === "under_review") return <Badge tone="royal">Under review</Badge>;
  if (status === "rejected") return <Badge tone="danger">Not published</Badge>;
  if (status === "archived") return <Badge tone="neutral">Archived</Badge>;
  if (status === "draft") return <Badge tone="neutral">Draft</Badge>;
  return <Badge tone="warning">Awaiting review</Badge>;
}

export default async function MyTestimoniesPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const user = await requireUser("/profile/testimonies");
  const [items, query] = await Promise.all([listMyTestimonies(user.id), searchParams]);

  return (
    <div className="space-y-4">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-2xl tracking-tight text-text">My testimonies</h1>
          <Link href="/testimonies" className="text-xs font-medium text-royal hover:underline">
            Published testimonies
          </Link>
        </div>
        <p className="text-sm text-text-2">
          Nothing appears publicly until a reviewer at the church approves it.
        </p>
        <Link
          href="/testimonies/submit"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Share a testimony
        </Link>
      </header>

      {query.submitted ? (
        <Notice tone="success" title="Thank you — sent for review">
          <p>A reviewer will look at it. The status below will change when they decide.</p>
        </Notice>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={<Quote aria-hidden="true" className="size-5" />}
          title="You have not shared a testimony yet"
          description="Tell the church what God has done. You choose whether your name is shown."
          action={
            <Link
              href="/testimonies/submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Share a testimony
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-3.5 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text">{item.title}</p>
                <p className="text-[0.65rem] text-text-2">
                  Submitted {formatListDate(item.createdAt)}
                  {item.hasAudio ? " · audio testimony" : ""}
                  {item.status === "published" && item.publishedAt
                    ? ` · published ${formatListDate(item.publishedAt)}`
                    : ""}
                </p>
              </div>
              {item.hasAudio ? <Badge tone="neutral">Audio</Badge> : null}
              <StatusBadge status={item.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
