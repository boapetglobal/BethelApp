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
import { isSupabaseConfigured } from "@/lib/env";
import { listActiveAnnouncements } from "@/lib/services/announcements";
import { getPublishedByDate } from "@/lib/services/devotionals";
import { getContinueListening } from "@/lib/services/sermons";
import { getChurchProfile, getHomeSections } from "@/lib/services/settings";
import { SOCIAL } from "@/lib/social";
import { latestVideos } from "@/lib/youtube";
import { YouTubePlayer } from "@/components/youtube/youtube-player";
import { CHURCH_TIMEZONE, churchHour, churchToday, greetingForHour } from "@/lib/utils";

export const dynamic = "force-dynamic";

const QUICK_ACTIONS = [
  { href: "/media", label: "Sermons", icon: Headphones },
  { href: "/events", label: "Events", icon: CalendarDays },
] as const;

const EXPLORE = [
  { href: "/hymns", label: "Hymns", icon: Music4 },
  { href: "/academy", label: "Academy", icon: GraduationCap },
  { href: "/departments", label: "Departments", icon: Users },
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
  const [devotional, announcements, resume, videos, profile, sections] = await Promise.all([
    configured ? getPublishedByDate(churchToday()) : Promise.resolve(null),
    configured ? listActiveAnnouncements(1) : Promise.resolve([]),
    user ? getContinueListening(user.id) : Promise.resolve(null),
    latestVideos(2),
    getChurchProfile(),
    getHomeSections(),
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

      {sections.greeting ? (
        <section className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[0.95rem] leading-tight text-text">
            {greetingForHour(hour)}
            {firstName ? `, ${firstName}` : ""}
          </p>
          <p className="mt-0.5 truncate text-[0.6rem] uppercase tracking-[0.16em] text-text-2">
            {profile.motto}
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
      ) : null}

      {/* Today's devotional — compact card, the app's daily reason to open. */}
      {sections.devotional ? (
        today ? (
        <Link
          href={`/devotional/${today.devotionalDate}`}
          className="block overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface"
        >
          <div className="bg-navy px-3.5 py-2 text-white">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.6rem] uppercase tracking-[0.18em] text-gold">
                {today.categoryName ?? "Today's devotional"}
              </p>
              <Badge tone="gold">Today</Badge>
            </div>
            <h1 className="mt-0.5 line-clamp-1 font-display text-base leading-snug">{today.title}</h1>
            {today.scriptureReference ? (
              <p className="mt-1 text-[0.7rem] font-medium text-white/70">{today.scriptureReference}</p>
            ) : null}
          </div>
          <div className="px-3.5 pb-2">
            {today.excerpt ? (
              <p className="line-clamp-1 text-[0.72rem] leading-snug text-text-2">{today.excerpt}</p>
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
        )
      ) : null}

      {sections.announcement && announcement ? (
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

      {sections.testimony ? (
        <Link
          href={
            user
              ? "/testimonies/submit"
              : "/login?next=%2Ftestimonies%2Fsubmit"
          }
          className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-border bg-surface px-3.5 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-2"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] text-gold-ink">
            <Quote aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-medium text-text">Share your testimony</span>
            <span className="block truncate text-[0.7rem] text-text-2">
              Tell the church what God has done.
            </span>
          </span>
          <span className="shrink-0 text-[0.65rem] font-medium text-royal">Share →</span>
        </Link>
      ) : null}

      {sections.continue && resume ? (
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
      {sections.quick_actions ? (
        <section aria-label="Quick actions" className="grid grid-cols-2 gap-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-1.5 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-royal" />
              <span className="text-[0.68rem] font-medium text-text">{action.label}</span>
            </Link>
          );
        })}
      </section>
      ) : null}

      {sections.explore ? (
        <section aria-label="Explore" className="grid grid-cols-3 gap-2">
        {EXPLORE.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[3rem] flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-1.5 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-text-2" />
              <span className="text-[0.65rem] font-medium text-text">{item.label}</span>
            </Link>
          );
        })}
      </section>
      ) : null}

      {sections.church_life ? (
        <section aria-label="Church life" className="grid grid-cols-3 gap-2">
        {CHURCH_LIFE.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[3rem] flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-border bg-surface px-1 py-2 transition-colors hover:border-border-strong"
            >
              <Icon aria-hidden="true" className="size-4 text-royal" />
              <span className="text-center text-[0.62rem] font-medium leading-tight text-text">
                {item.label}
              </span>
            </Link>
          );
        })}
      </section>
      ) : null}

      {sections.watch && videos.length > 0 ? (
        <section aria-labelledby="yt-heading" className="space-y-2">
          <h2 id="yt-heading" className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-text-2">
            Watch
          </h2>
          <YouTubePlayer videos={videos} compact />
        </section>
      ) : null}

      <footer className="pb-1 pt-1 text-center">
        <p className="text-[0.6rem] uppercase tracking-[0.2em] text-gold">{profile.identity}</p>
        <p className="mt-0.5 text-[0.7rem] text-text-2">{profile.motto}</p>
      </footer>
    </div>
  );
}
