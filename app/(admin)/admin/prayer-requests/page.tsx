import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listPrayerRequests } from "@/lib/services/prayer-admin";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Prayer requests" };
export const dynamic = "force-dynamic";

const TABS = ["all", "submitted", "assigned", "follow_up", "resolved", "archived"] as const;

export default async function AdminPrayerRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (
    !access.permissions.has("prayer_request:read_assigned") &&
    !access.permissions.has("prayer_request:read_all")
  ) {
    return (
      <Notice tone="warning" title="You do not have access to prayer requests">
        <p>Prayer requests are visible only to the prayer team and church administrators.</p>
      </Notice>
    );
  }

  const params = await searchParams;
  const status = TABS.includes((params.status ?? "all") as (typeof TABS)[number])
    ? (params.status ?? "all")
    : "all";

  const requests = await listPrayerRequests(status);
  const seesAll = access.permissions.has("prayer_request:read_all");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Prayer requests</h1>
        <p className="mt-1 text-sm text-text-2">
          {seesAll
            ? "All submitted requests, including confidential ones."
            : "Requests assigned to you. Unassigned requests stay hidden until a coordinator assigns them."}
        </p>
      </header>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab}
            href={tab === "all" ? "/admin/prayer-requests" : `/admin/prayer-requests?status=${tab}`}
            aria-current={status === tab ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm capitalize ${
              status === tab
                ? "border-royal text-royal-ink"
                : "border-border-strong text-text-2 hover:text-text"
            }`}
          >
            {tab.replace("_", " ")}
          </Link>
        ))}
      </nav>

      {requests.length === 0 ? (
        <EmptyState
          title={status === "all" ? "No requests to work" : `No ${status.replace("_", " ")} requests`}
          description={
            seesAll
              ? "New submissions appear here immediately. Nothing is hidden from you."
              : "Nothing is assigned to you yet. A coordinator assigns requests to the prayer team."
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {requests.map((request) => (
            <li key={request.id} className="flex flex-wrap items-start gap-3 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/prayer-requests/${request.id}`}
                  className="text-sm font-medium text-text hover:text-royal-ink"
                >
                  {request.title}
                </Link>
                <p className="mt-0.5 text-xs text-text-2">
                  {formatListDate(request.createdAt)}
                  {request.categoryName ? ` · ${request.categoryName}` : ""}
                  {request.isAnonymous ? " · anonymous" : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {request.isConfidential ? <Badge tone="warning">Confidential</Badge> : null}
                {request.wantsFollowUp ? <Badge tone="royal">Follow-up</Badge> : null}
                <Badge tone={request.status === "resolved" ? "success" : "neutral"}>
                  {request.status.replace("_", " ")}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-text-2">
        Every status change, assignment and note edit is written to the audit log.
      </p>
    </div>
  );
}
