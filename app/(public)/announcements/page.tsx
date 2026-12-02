import type { Metadata } from "next";
import { Megaphone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { listActiveAnnouncements } from "@/lib/services/announcements";
import { formatListDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Announcements" };
export const revalidate = 120;

export default async function AnnouncementsPage() {
  const announcements = await listActiveAnnouncements(20);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Announcements</h1>
        <p className="mt-1 text-sm text-text-2">What the church needs you to know this week.</p>
      </header>

      {announcements.length === 0 ? (
        <EmptyState
          icon={<Megaphone aria-hidden="true" className="size-5" />}
          title="No announcements right now"
          description="Church notices appear here while they are active."
        />
      ) : (
        <ul className="space-y-3">
          {announcements.map((item) => (
            <li key={item.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                {item.priority !== "normal" ? (
                  <Badge tone={item.priority === "urgent" ? "danger" : "warning"}>{item.priority}</Badge>
                ) : null}
                {item.publishedAt ? (
                  <span className="text-xs text-text-2">{formatListDate(item.publishedAt)}</span>
                ) : null}
              </div>
              <h2 className="mt-1 text-base font-semibold text-text">{item.title}</h2>
              <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-text-2">
                {item.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
