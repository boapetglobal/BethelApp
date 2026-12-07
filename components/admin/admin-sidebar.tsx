"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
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

import type { Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

type Item = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  needs: readonly Permission[];
};

const GROUPS: Array<{ title: string; items: Item[] }> = [
  {
    title: "Content",
    items: [
      { href: "/admin/devotionals", label: "Devotionals", icon: FileText, needs: ["devotional:read"] },
      { href: "/admin/reading-plans", label: "Reading Plans", icon: BookOpen, needs: ["bible_plan:read"] },
    ],
  },
  {
    title: "Media",
    items: [
      { href: "/admin/sermons", label: "Sermons", icon: Megaphone, needs: ["sermon:read"] },
      { href: "/admin/hymns", label: "Hymns", icon: Music4, needs: ["hymn:read"] },
    ],
  },
  {
    title: "Church",
    items: [
      { href: "/admin/events", label: "Events", icon: CalendarDays, needs: ["event:read"] },
      {
        href: "/admin/announcements",
        label: "Announcements",
        icon: Megaphone,
        needs: ["announcement:read"],
      },
      {
        href: "/admin/courses",
        label: "Discipleship",
        icon: GraduationCap,
        needs: ["course:read"],
      },
      {
        href: "/admin/departments",
        label: "Departments",
        icon: UsersRound,
        needs: ["department:approve", "department:manage"],
      },
    ],
  },
  {
    title: "People & Care",
    items: [
      { href: "/admin/members", label: "Members", icon: Users, needs: ["member:read"] },
      {
        href: "/admin/prayer-requests",
        label: "Prayer Requests",
        icon: Heart,
        needs: ["prayer_request:read_assigned", "prayer_request:read_all"],
      },
      {
        href: "/admin/appointments",
        label: "Appointments",
        icon: CalendarDays,
        needs: ["appointment:read", "appointment:manage"],
      },
      {
        href: "/admin/testimonies",
        label: "Testimonies",
        icon: Megaphone,
        needs: ["testimony:review"],
      },
    ],
  },
  {
    title: "System",
    items: [
      { href: "/admin/settings", label: "Settings", icon: ShieldCheck, needs: ["settings:read"] },
    ],
  },
];

function groupId(title: string) {
  return `admin-group-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
}

/** Renders only permitted modules, as an accordion with the active group open. */
export function AdminSidebar({ permissions }: { permissions: readonly Permission[] }) {
  const pathname = usePathname();
  const allowed = new Set(permissions);

  const groups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.needs.length === 0 || item.needs.some((permission) => allowed.has(permission)),
    ),
  })).filter((group) => group.items.length > 0);

  const activeGroup =
    groups.find((group) =>
      group.items.some(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
      ),
    )?.title ?? null;

  const [openGroup, setOpenGroup] = useState<string | null>(activeGroup);

  // On refresh or navigation, return to the group that owns the current page.
  useEffect(() => {
    setOpenGroup(activeGroup);
  }, [activeGroup]);

  return (
    <aside className="flex w-full flex-col border-b border-border bg-surface lg:h-dvh lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="border-b border-border px-4 py-4">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-text-2">
          BETHEL Admin
        </p>
      </div>

      <div className="sticky top-0 z-10 border-b border-border bg-surface px-2 py-2">
        <Link
          href="/admin"
          aria-current={pathname === "/admin" ? "page" : undefined}
          className={cn(
            "flex min-h-9 items-center gap-2.5 rounded-[var(--radius-sm)] px-2 text-sm",
            pathname === "/admin"
              ? "bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] font-medium text-royal-ink"
              : "text-text-2 hover:bg-surface-2 hover:text-text",
          )}
        >
          <LayoutDashboard aria-hidden={true} className="size-4" />
          Dashboard
        </Link>
      </div>

      <nav aria-label="Administration" className="flex-1 overflow-y-auto px-2 pb-4 pt-2">
        {groups.map((group) => {
          const open = openGroup === group.title;
          const id = groupId(group.title);
          return (
            <div key={group.title} className="mb-3">
              <button
                type="button"
                onClick={() => setOpenGroup(open ? null : group.title)}
                aria-expanded={open}
                aria-controls={id}
                className="flex w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-text-2 hover:bg-surface-2 hover:text-text"
              >
                {group.title}
                <ChevronDown
                  aria-hidden="true"
                  className={cn("size-3.5 transition-transform", open && "rotate-180")}
                />
              </button>

              {open ? (
                <ul id={id} className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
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
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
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


