"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  FileText,
  GraduationCap,
  Heart,
  LayoutDashboard,
  Megaphone,
  Music4,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Item = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  phase?: number;
};

const GROUPS: Array<{ title: string; items: Item[] }> = [
  {
    title: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Content",
    items: [
      { href: "/admin/devotionals", label: "Devotionals", icon: FileText },
      { href: "/admin/reading-plans", label: "Reading Plans", icon: BookOpen, phase: 3 },
    ],
  },
  {
    title: "Media",
    items: [
      { href: "/admin/sermons", label: "Sermons", icon: Megaphone },
      { href: "/admin/hymns", label: "Hymns", icon: Music4 },
    ],
  },
  {
    title: "Church",
    items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays },
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
      { href: "/admin/courses", label: "Discipleship", icon: GraduationCap },
      { href: "/admin/departments", label: "Departments", icon: UsersRound },
    ],
  },
  {
    title: "People & Care",
    items: [
      { href: "/admin/prayer-requests", label: "Prayer Requests", icon: Heart },
      { href: "/admin/testimonies", label: "Testimonies", icon: Megaphone },
      { href: "/admin/members", label: "Members", icon: Users, phase: 8 },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: ShieldCheck, phase: 8 },
    ],
  },
];

/**
 * Only the dashboard is routable today. Everything else is rendered disabled
 * with its phase, so there are no dead links and no pretend modules.
 */
export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex w-full flex-col border-b border-border bg-surface lg:h-dvh lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="px-4 py-4">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-text-2">
          BETHEL Admin
        </p>
      </div>

      <nav aria-label="Administration" className="flex-1 overflow-y-auto px-2 pb-4">
        {GROUPS.map((group) => (
          <div key={group.title} className="mb-4">
            <p className="px-2 pb-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-text-2">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                const disabled = Boolean(item.phase);
                return (
                  <li key={item.href}>
                    {disabled ? (
                      <span
                        aria-disabled="true"
                        className="flex min-h-9 cursor-not-allowed items-center gap-2.5 rounded-[var(--radius-sm)] px-2 text-sm text-text-2 opacity-70"
                      >
                        <Icon aria-hidden={true} className="size-4" />
                        <span className="flex-1">{item.label}</span>
                        <Badge tone="phase">P{item.phase}</Badge>
                      </span>
                    ) : (
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-9 items-center gap-2.5 rounded-[var(--radius-sm)] px-2 text-sm",
                          active
                            ? "bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] font-medium text-royal-ink"
                            : "text-text-2 hover:bg-surface-2 hover:text-text",
                        )}
                      >
                        <Icon aria-hidden={true} className="size-4" />
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <Link
          href="/"
          className="flex min-h-9 items-center justify-center rounded-[var(--radius-sm)] border border-border-strong px-3 text-sm text-text hover:bg-surface-2"
        >
          Back to app
        </Link>
      </div>
    </aside>
  );
}
