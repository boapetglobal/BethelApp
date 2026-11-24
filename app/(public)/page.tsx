import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  GraduationCap,
  Headphones,
  HeartHandshake,
  Megaphone,
  Music4,
  Play,
  Quote,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { CHURCH, isSupabaseConfigured } from "@/lib/env";
import { listActiveAnnouncements } from "@/lib/services/announcements";
import { getPublishedByDate } from "@/lib/services/devotionals";
import { getContinueListening } from "@/lib/services/sermons";
import { churchToday } from "@/lib/utils";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  { href: "/bible", label: "Bible", icon: BookOpen },
  { href: "/prayer", label: "Prayer", icon: HeartHandshake },
  { href: "/media", label: "Sermons", icon: Headphones },
  { href: "/events", label: "Events", icon: CalendarDays },
] as const;

const EXPLORE = [
  { href: "/hymns", label: "Hymns", icon: Music4, note: "Lyrics & Yoruba hymns" },
  { href: "/courses", label: "Courses", icon: GraduationCap, note: "Grow as a disciple" },
  { href: "/announcements", label: "Notices", icon: Megaphone, note: "Church announcements" },
  { href: "/bible/search", label: "Search", icon: Sparkles, note: "Search the scriptures" },
] as const;

export default async function HomePage() {
  const user = await getCurrentUser();
  const configured = isSupabaseConfigured();
  const [devotional, announcements, resume] = await Promise.all([
    configured ? getPublishedByDate(churchToday()) : Promise.resolve(null),
    configured ? listActiveAnnouncements(1) : Promise.resolve([]),
    user ? getContinueListening(user.id) : Promise.resolve(null),
  ]);

  const needsSchema =
    devotional !== null &&
    !devotional.ok &&
    "code" in devotional &&
    devotional.code === "not-migrated";
  const today = devotional && devotional.ok ? devotional.data : null;
  const announcement = announcements[0] ?? null;

  return (
    <div className="space-y-4 pb-2">
      {!configured || needsSchema ? (
        <Notice
          tone="setup"
          title={configured ? "Database schema not applied" : "Setup required"}
          action={
            <p className="text-sm text-text-2">
              {configured
                ? "The project answers but the tables are missing. Apply supabase/migrations, then reload."
                : "Add your Supabase URL and anon key to .env.local, then reload."}{" "}
              No invented content is shown meanwhile.
            </p>
          }
        >
          <p>The shell and design system work; content appears once the database is ready.</p>
        </Notice>
      ) : null}

      {/* Today's devotional — the first thing a member opens the app for. */}
      {today ? (
        <Link
          href={`/devotional/${today.devotionalDate}`}
          className="block overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface"
        >
          <div className="bg-navy px-5 py-5 text-white">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-gold">
                {today.categoryName ?? "Today's devotional"}
              </p>
              <Badge tone="gold">Today</Badge>
            </div>
            <h1 className="mt-2 line-clamp-3 font-display text-2xl leading-snug sm:text-3xl">
              {today.title}
            </h1>
            {today.scriptureReference ? (
              <p className="mt-1.5 text-xs font-medium text-white/70">{today.scriptureReference}</p>
            ) : null}
          </div>
          <div className="px-5 py-4">
            {today.excerpt ? (
              <p className="line-clamp-3 text-sm leading-relaxed text-text-2">{today.excerpt}</p>
            ) : null}
            <p className="mt-3 text-sm font-medium text-royal">Read now →</p>
          </div>
        </Link>
      ) : (
        <Link
          href="/devotional"
          className="flex items-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-border-strong bg-surface p-4"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2">
            <Quote aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-text">No devotional for today yet</span>
            <span className="block text-xs text-text-2">Browse the archive meanwhile</span>
          </span>
        </Link>
      )}

      {announcement ? (
        <Link
          href="/announcements"
          className="flex items-start gap-3 rounded-[var(--radius-xl)] border border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] p-3.5"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-warning-ink">
            <Megaphone aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-text">{announcement.title}</span>
            <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-text-2">
              {announcement.message}
            </span>
          </span>
        </Link>
      ) : null}

      {resume ? (
        <Link
          href={`/media/${resume.slug}?t=${resume.position}`}
          className="flex items-center gap-3 rounded-[var(--radius-xl)] border border-border bg-surface p-3.5"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-royal text-white">
            <Play aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.65rem] uppercase tracking-[0.16em] text-text-2">
              Continue listening
            </span>
            <span className="mt-0.5 block truncate text-sm font-medium text-text">{resume.title}</span>
            <span className="block text-xs text-text-2">
              {resume.speaker ? `${resume.speaker} · ` : ""}resume at {Math.floor(resume.position / 60)} min
            </span>
          </span>
        </Link>
      ) : null}

      {/* Quick actions — four large targets, thumb-reachable. */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex min-h-[5.5rem] flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-4 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-5 text-royal" />
              <span className="text-sm font-medium text-text">{action.label}</span>
            </Link>
          );
        })}
      </section>

      <section aria-labelledby="explore-heading" className="space-y-3">
        <h2 id="explore-heading" className="text-sm font-semibold uppercase tracking-[0.14em] text-text-2">
          Explore
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {EXPLORE.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[var(--radius-xl)] border border-border bg-surface p-3.5 transition-colors hover:border-border-strong"
              >
                <Icon aria-hidden="true" className="size-4 text-text-2" />
                <p className="mt-2 text-sm font-medium text-text">{item.label}</p>
                <p className="text-[0.7rem] leading-snug text-text-2">{item.note}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <footer className="pb-2 pt-3 text-center">
        <p className="text-[0.65rem] uppercase tracking-[0.22em] text-gold">{CHURCH.identity}</p>
        <p className="mt-1 text-xs text-text-2">{CHURCH.motto}</p>
        <p className="mt-2 text-[0.65rem] text-text-2">{CHURCH.ministry}</p>
      </footer>
    </div>
  );
}
