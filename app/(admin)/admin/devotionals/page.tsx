import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listForAdmin } from "@/lib/services/devotionals";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Devotionals" };
export const dynamic = "force-dynamic";

const STATUS_TABS = ["all", "draft", "scheduled", "published", "archived"] as const;

export default async function AdminDevotionalsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("devotional:update")) {
    return (
      <Notice tone="warning" title="You do not have access to devotionals">
        <p>Your role can use the dashboard but not edit devotional content.</p>
      </Notice>
    );
  }

  const params = await searchParams;
  const status = STATUS_TABS.includes((params.status ?? "all") as (typeof STATUS_TABS)[number])
    ? (params.status ?? "all")
    : "all";

  const result = await listForAdmin(status);
  const canCreate = access.permissions.has("devotional:create");

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl tracking-tight text-text">Devotionals</h1>
          <p className="mt-1 text-sm text-text-2">
            Publishing runs on the church calendar. Drafts are invisible to the public.
          </p>
        </div>
        {canCreate ? (
          <Link
            href="/admin/devotionals/new"
            className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
          >
            New devotional
          </Link>
        ) : null}
      </header>

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <Link
            key={tab}
            href={tab === "all" ? "/admin/devotionals" : `/admin/devotionals?status=${tab}`}
            aria-current={status === tab ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm capitalize ${
              status === tab
                ? "border-royal text-royal-ink"
                : "border-border-strong text-text-2 hover:text-text"
            }`}
          >
            {tab}
          </Link>
        ))}
      </nav>

      {!result.ok ? (
        <Notice tone="danger" title="Devotionals could not be loaded">
          <p>{result.error}</p>
        </Notice>
      ) : result.data.length === 0 ? (
        <EmptyState
          title={status === "all" ? "No devotionals yet" : `No ${status} devotionals`}
          description={
            canCreate
              ? "Create the first one. It stays a draft until you publish or schedule it."
              : "Nothing matches this filter."
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {result.data.map((devotional) => (
            <li
              key={devotional.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3.5"
            >
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/devotionals/${devotional.id}`}
                  className="text-sm font-medium text-text hover:text-royal-ink"
                >
                  {devotional.title}
                </Link>
                <p className="text-xs text-text-2">
                  {formatLongDate(devotional.devotionalDate)}
                  {devotional.categoryName ? ` · ${devotional.categoryName}` : ""}
                </p>
              </div>

              <Badge
                tone={
                  devotional.status === "published"
                    ? "success"
                    : devotional.status === "scheduled"
                      ? "warning"
                      : devotional.status === "archived"
                        ? "neutral"
                        : "phase"
                }
              >
                {devotional.status}
              </Badge>

              <Link
                href={`/admin/devotionals/${devotional.id}`}
                className="text-sm font-medium text-royal hover:underline"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
