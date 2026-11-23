import Link from "next/link";
import { BookOpen, CalendarDays, Headphones, HeartHandshake, Megaphone, Play, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { DevotionalCard } from "@/components/devotional/devotional-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { Crest, Wordmark } from "@/components/bethel/logo";
import { getCurrentUser } from "@/lib/auth/session";
import { CHURCH, isSupabaseConfigured } from "@/lib/env";
import { getPublishedByDate } from "@/lib/services/devotionals";
import { listActiveAnnouncements } from "@/lib/services/announcements";
import { getContinueListening } from "@/lib/services/sermons";
import { CHURCH_TIMEZONE, churchHour, churchToday, greetingForHour } from "@/lib/utils";

export default async function HomePage() {
  const user = await getCurrentUser();
  const hour = churchHour(CHURCH_TIMEZONE);
  const configured = isSupabaseConfigured();
  const firstName = user?.displayName.trim().split(/\s+/)[0] ?? "";
  const today = churchToday();
  const todaysDevotional = configured ? await getPublishedByDate(today) : null;
  const resume = user ? await getContinueListening(user.id) : null;
  const announcements = configured ? await listActiveAnnouncements(1) : [];
  const latestAnnouncement = announcements[0] ?? null;

  const quickActions = [
    { href: "/bible", label: "Bible", icon: BookOpen },
    { href: "/prayer", label: "Prayer", icon: HeartHandshake },
    { href: "/media", label: "Sermons", icon: Headphones },
    { href: "/events", label: "Events", icon: CalendarDays },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting + church identity — §7 A/B. No database required. */}
      <section className="relative overflow-hidden rounded-[var(--radius-xl)] bg-navy px-5 py-6 text-white sm:px-7 sm:py-8">
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-white/95 p-1.5">
            <Crest size={44} priority />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight sm:text-3xl">
              {greetingForHour(hour)}
              {firstName ? `, ${firstName}` : ""}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              {user ? "Welcome back." : `Welcome to ${CHURCH.ministryShort}.`}
            </p>
            <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-gold">
              {CHURCH.motto}
            </p>
          </div>
        </div>
      </section>

      {!configured || (todaysDevotional && !todaysDevotional.ok && todaysDevotional.code === "not-migrated") ? (
        <Notice
          tone="setup"
          title={
            configured
              ? "Connected to Supabase — but the schema has not been applied"
              : "Setup required — the database is not connected yet"
          }
          action={
            <p className="text-sm text-text-2">
              {configured ? (
                <>
                  The project answers, but the tables do not exist yet. Apply{" "}
                  <code className="rounded bg-surface-2 px-1.5 py-0.5">supabase/migrations</code>{" "}
                  with <code className="rounded bg-surface-2 px-1.5 py-0.5">supabase db push</code>,
                  then reload.
                </>
              ) : (
                <>
                  Copy <code className="rounded bg-surface-2 px-1.5 py-0.5">.env.example</code> to{" "}
                  <code className="rounded bg-surface-2 px-1.5 py-0.5">.env.local</code>, then add
                  your project URL and anon key.
                </>
              )}{" "}
              Until then this shell intentionally shows no invented church content.
            </p>
          }
        >
          <p>
            The application shell, design system and navigation are live. Devotionals, the
            Bible reader and prayer tools appear as their phases land.
          </p>
        </Notice>
      ) : null}

      {latestAnnouncement ? (
        <Link
          href="/announcements"
          className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] p-3"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-warning-ink">
            <Megaphone aria-hidden="true" className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-text">{latestAnnouncement.title}</span>
            <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-text-2">
              {latestAnnouncement.message}
            </span>
          </span>
          <span className="text-xs font-medium text-royal">All notices</span>
        </Link>
      ) : null}

      {resume ? (
        <section aria-labelledby="resume-heading" className="space-y-3">
          <SectionHeading id="resume-heading" title="Continue listening" />
          <Link
            href={`/media/${resume.slug}?t=${resume.position}`}
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3 transition-colors hover:border-border-strong"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-royal text-white">
              <Play aria-hidden="true" className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-text">{resume.title}</span>
              <span className="block text-xs text-text-2">
                {resume.speaker ? `${resume.speaker} · ` : ""}
                resume at {Math.floor(resume.position / 60)} min
              </span>
            </span>
          </Link>
        </section>
      ) : null}

      {/* Today's Devotional — Phase 2 */}
      <section aria-labelledby="devotional-heading" className="space-y-3">
        <SectionHeading id="devotional-heading" title="Today's Devotional" />
        {todaysDevotional === null ? (
          <EmptyState
            icon={<Sparkles aria-hidden="true" className="size-5" />}
            title="No devotional published yet"
            description="Once the devotional editor publishes, today's word appears here — with the date resolved in Africa/Lagos, not from your device clock."
          />
        ) : !todaysDevotional.ok ? (
          <Notice tone="warning" title="Today's devotional could not be loaded">
            <p>{todaysDevotional.error}</p>
          </Notice>
        ) : !todaysDevotional.data ? (
          <EmptyState
            icon={<Sparkles aria-hidden="true" className="size-5" />}
            title="Nothing published for today"
            description="The church has not published a devotional for this date yet. Yesterday's are in the archive."
          />
        ) : (
          <DevotionalCard devotional={todaysDevotional.data} />
        )}
      </section>

      {/* Verse of the Day — Phase 2 */}
      <section aria-labelledby="verse-heading" className="space-y-3">
        <SectionHeading id="verse-heading" title="Verse of the Day" badge="Phase 2" />
        <EmptyState
          compact
          title="Awaiting a licensed translation"
          description="Scripture text is not shown until a Bible version with verified licence terms is configured. Nothing is paraphrased or invented."
        />
      </section>

      {/* Quick actions — real navigation, no placeholder links */}
      <section aria-labelledby="actions-heading" className="space-y-3">
        <SectionHeading id="actions-heading" title="Quick Actions" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-border bg-surface px-3 py-4 text-sm font-medium text-text transition-colors hover:bg-surface-2"
              >
                <Icon aria-hidden="true" className="size-5 text-royal" />
                {action.label}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Roadmap honesty block — removed once phases land */}
      <section aria-labelledby="coming-heading" className="space-y-3">
        <SectionHeading id="coming-heading" title="Being built" />
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {[
            { phase: 2, label: "Daily devotional, archive and publishing CMS" },
            { phase: 3, label: "Bible reader with multiple translations" },
            { phase: 4, label: "Private prayer journal and church prayer requests" },
            { phase: 5, label: "Sermon audio, hymns and downloads" },
            { phase: 6, label: "Events, announcements and notifications" },
          ].map((item) => (
            <li key={item.phase} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="text-sm text-text">{item.label}</span>
              <Badge tone="phase">Phase {item.phase}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <footer className="pb-4 pt-2 text-center">
        <Wordmark size="sm" className="items-center opacity-70" />
        <p className="mt-2 text-xs text-text-2">{CHURCH.ministry}</p>
        <p className="text-xs text-text-2">{CHURCH.identity}</p>
      </footer>
    </div>
  );
}

function SectionHeading({
  id,
  title,
  badge,
}: {
  id: string;
  title: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="text-lg font-semibold tracking-tight text-text">
        {title}
      </h2>
      {badge ? <Badge tone="phase">{badge}</Badge> : null}
    </div>
  );
}
