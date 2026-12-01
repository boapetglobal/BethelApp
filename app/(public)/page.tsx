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
  Search,
  Sparkles,
  Users,
} from "lucide-react";

import { Crest } from "@/components/bethel/logo";
import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { CHURCH, isSupabaseConfigured } from "@/lib/env";
import { listActiveAnnouncements } from "@/lib/services/announcements";
import { getPublishedByDate } from "@/lib/services/devotionals";
import { getContinueListening } from "@/lib/services/sermons";
import { SOCIAL } from "@/lib/social";
import { CHURCH_TIMEZONE, churchHour, churchToday, greetingForHour } from "@/lib/utils";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  { href: "/bible", label: "Bible", icon: BookOpen },
  { href: "/prayer", label: "Prayer", icon: HeartHandshake },
  { href: "/media", label: "Sermons", icon: Headphones },
  { href: "/events", label: "Events", icon: CalendarDays },
] as const;

const EXPLORE = [
  { href: "/hymns", label: "Hymns", icon: Music4 },
  { href: "/academy", label: "Academy", icon: GraduationCap },
  { href: "/departments", label: "Departments", icon: Users },
  { href: "/bible/search", label: "Search", icon: Search },
] as const;

const CHURCH_LIFE = [
  { href: "/media?category=bible_study", label: "Bible Study", icon: BookOpen },
  { href: "/media?category=sunday_school", label: "Sunday School", icon: Sparkles },
  { href: "/announcements", label: "Notices", icon: Megaphone },
] as const;

export default async function HomePage() {
  const user = await getCurrentUser();
  const configured = isSupabaseConfigured();
  const hour = churchHour(CHURCH_TIMEZONE);
  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? "";
  const [devotional, announcements, resume] = await Promise.all([
    configured ? getPublishedByDate(churchToday()) : Promise.resolve(null),
    configured ? listActiveAnnouncements(1) : Promise.resolve([]),
    user ? getContinueListening(user.id) : Promise.resolve(null),
  ]);

  const needsSchema =
    devotional !== null && !devotional.ok && "code" in devotional && devotional.code === "not-migrated";
  const today = devotional && devotional.ok ? devotional.data : null;
  const announcement = announcements[0] ?? null;

  return (
    <div className="space-y-3 pb-1">
      {!configured || needsSchema ? (
        <Notice
          tone="setup"
          title={configured ? "Database schema not applied" : "Setup required"}
          action={
            <p className="text-sm text-text-2">
              {configured
                ? "Apply supabase/migrations, then reload."
                : "Add your Supabase URL and anon key to .env.local, then reload."}
            </p>
          }
        >
          <p>No invented content is shown meanwhile.</p>
        </Notice>
      ) : null}

      <section className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[0.95rem] leading-tight text-text">
            {greetingForHour(hour)}
            {firstName ? `, ${firstName}` : ""}
          </p>
          <p className="mt-0.5 truncate text-[0.6rem] uppercase tracking-[0.16em] text-text-2">
            {CHURCH.motto}
          </p>
        </div>
        {user?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt=""
            className="size-[46px] shrink-0 rounded-full object-cover"
          />
        ) : (
          <Crest size={46} />
        )}
      </section>

      {/* Today's devotional — compact card, the app's daily reason to open. */}
      {today ? (
        <Link
          href={`/devotional/${today.devotionalDate}`}
          className="block overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface"
        >
          <div className="bg-navy px-4 py-3.5 text-white">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.6rem] uppercase tracking-[0.18em] text-gold">
                {today.categoryName ?? "Today's devotional"}
              </p>
              <Badge tone="gold">Today</Badge>
            </div>
            <h1 className="mt-1.5 line-clamp-2 font-display text-xl leading-snug">{today.title}</h1>
            {today.scriptureReference ? (
              <p className="mt-1 text-[0.7rem] font-medium text-white/70">{today.scriptureReference}</p>
            ) : null}
          </div>
          <div className="px-4 py-3">
            {today.excerpt ? (
              <p className="line-clamp-2 text-xs leading-relaxed text-text-2">{today.excerpt}</p>
            ) : null}
            <p className="mt-2 text-xs font-medium text-royal">Read now →</p>
          </div>
        </Link>
      ) : (
        <Link
          href="/devotional"
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-surface px-3.5 py-3"
        >
          <Quote aria-hidden="true" className="size-4 shrink-0 text-text-2" />
          <span className="text-xs text-text-2">
            <span className="font-medium text-text">No devotional today</span> — browse the archive
          </span>
        </Link>
      )}

      {announcement ? (
        <Link
          href="/announcements"
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] px-3.5 py-2.5"
        >
          <Megaphone aria-hidden="true" className="size-4 shrink-0 text-warning-ink" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-text">{announcement.title}</span>
            <span className="block truncate text-[0.7rem] text-text-2">{announcement.message}</span>
          </span>
        </Link>
      ) : null}

      {resume ? (
        <Link
          href={`/media/${resume.slug}?t=${resume.position}`}
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-border bg-surface px-3 py-2.5"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-royal text-white">
            <Play aria-hidden="true" className="size-3.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-medium text-text">{resume.title}</span>
            <span className="block text-[0.7rem] text-text-2">
              Continue · {Math.floor(resume.position / 60)} min in
            </span>
          </span>
        </Link>
      ) : null}

      {/* Four compact targets — thumb-reachable, one row. */}
      <section aria-label="Quick actions" className="grid grid-cols-4 gap-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex min-h-[4.25rem] flex-col items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-2 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-royal" />
              <span className="text-[0.68rem] font-medium text-text">{action.label}</span>
            </Link>
          );
        })}
      </section>

      <section aria-label="Explore" className="grid grid-cols-4 gap-2">
        {EXPLORE.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-1.5 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-text-2" />
              <span className="text-[0.65rem] text-text-2">{item.label}</span>
            </Link>
          );
        })}
      </section>

      {SOCIAL.youtube ? (
        <a
          href={SOCIAL.youtube}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-border bg-surface px-3.5 py-2.5"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#FF0000] text-[0.6rem] font-bold text-white">
            ▶
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-text">Watch on YouTube</span>
            <span className="block text-[0.7rem] text-text-2">Services and teachings</span>
          </span>
        </a>
      ) : null}

      <section aria-label="Church life" className="grid grid-cols-3 gap-2">
        {CHURCH_LIFE.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-2 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-royal" />
              <span className="text-center text-[0.62rem] font-medium leading-tight text-text">
                {item.label}
              </span>
            </Link>
          );
        })}
      </section>

      <footer className="pb-1 pt-1 text-center">
        <p className="text-[0.6rem] uppercase tracking-[0.2em] text-gold">{CHURCH.identity}</p>
        <p className="mt-0.5 text-[0.7rem] text-text-2">{CHURCH.motto}</p>
      </footer>
    </div>
  );
}
