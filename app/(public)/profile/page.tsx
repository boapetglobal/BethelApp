import type { Metadata } from "next";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  CalendarClock,
  ChevronRight,
  LogOut,
  Mail,
  Phone,
  Quote,
  Settings,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

import { Notice } from "@/components/ui/notice";
import { signOut } from "@/app/(auth)/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { getChurchProfile } from "@/lib/services/settings";
import { initials } from "@/lib/utils";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

const ROWS = [
  {
    label: "My departments",
    description: "Teams you belong to and requests",
    icon: UsersRound,
    href: "/profile/departments",
  },
  {
    label: "Appointments",
    description: "Book time with the pastor",
    icon: CalendarClock,
    href: "/appointments",
  },
  {
    label: "Bookmarks",
    description: "Saved devotionals",
    icon: BookMarked,
    href: "/profile/bookmarks",
  },
  {
    label: "My testimonies",
    description: "Share and track approval",
    icon: Quote,
    href: "/profile/testimonies",
  },
  {
    label: "Reading plans",
    description: "Guided journeys and your progress",
    icon: BookOpen,
    href: "/reading-plans",
  },
  {
    label: "Account settings",
    description: "Name, phone and appearance",
    icon: Settings,
    href: "/profile/settings",
  },
  {
    label: "Privacy and data",
    description: "Download or delete what you own",
    icon: ShieldCheck,
    href: "/profile/settings",
  },
] as const;

export default async function ProfilePage() {
  const [user, profile] = await Promise.all([getCurrentUser(), getChurchProfile()]);
  const configured = isSupabaseConfigured();

  let phone: string | null = null;
  let phoneVerified = false;
  if (user) {
    const supabase = await createClient();
    if (supabase) {
      const res = await supabase.from("profiles").select("phone, phone_verified").eq("id", user.id).maybeSingle();
      if (!res.error) {
        phone = (res.data?.phone as string | null) ?? null;
        phoneVerified = Boolean(res.data?.phone_verified);
      } else {
        const fallback = await supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle();
        phone = (fallback.data?.phone as string | null) ?? null;
      }
    }
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl tracking-tight text-text">Profile</h1>
        {user ? (
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-strong px-3 text-xs text-text-2 hover:bg-surface-2"
            >
              <LogOut aria-hidden="true" className="size-3.5" />
              Sign out
            </button>
          </form>
        ) : null}
      </header>

      {user ? (
        <section className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy text-base font-semibold text-white">
            {initials(user.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-text">{user.displayName}</p>
            <p className="truncate text-xs text-text-2">{user.email}</p>
          </div>
        </section>
      ) : (
        <Notice
          tone="info"
          title={configured ? "You are browsing as a guest" : "Sign-in is not configured yet"}
        >
          <p>
            {configured
              ? "Public content is open to everyone. Sign in to keep a prayer journal, save verses and track progress."
              : "Add your Supabase URL and anon key to .env.local to enable accounts."}
          </p>
          {configured ? (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Sign in
            </Link>
          ) : null}
        </Notice>
      )}

      <section className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--gold)_10%,transparent)] p-3.5">
        <div>
          <p className="text-sm font-medium text-text">Support the Ministry</p>
          <p className="text-xs text-text-2">Giving keeps every part of this app free.</p>
        </div>
        <Link
          href="/give"
          className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
        >
          Give
        </Link>
      </section>

      <section className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] text-gold-ink">
            <Quote aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-text">Share your testimony</p>
            <p className="text-xs text-text-2">Tell the church what God has done.</p>
          </div>
        </div>
        <Link
          href="/testimonies/submit"
          className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
        >
          Share
        </Link>
      </section>

      <nav aria-label="Profile sections">
        <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
          {ROWS.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.label}>
                <Link
                  href={row.href}
                  className="flex min-h-14 items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-text">{row.label}</span>
                    <span className="block text-xs text-text-2">{row.description}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-4 text-text-2" />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="px-1 text-xs leading-relaxed text-text-2">
        Your prayer journal and Bible notes are private to you. No administrator can read them.
      </p>

      {user && ((phone && !phoneVerified) || !user.emailVerified) ? (
        <section
          aria-label="Account notices"
          className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-text-2">
              Notifications
            </p>
            <span className="rounded-full bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] px-2 py-0.5 text-[0.6rem] font-semibold text-warning-ink">
              {(phone && !phoneVerified ? 1 : 0) + (user.emailVerified ? 0 : 1)}
            </span>
          </div>
          <div className="max-h-44 divide-y divide-border overflow-y-auto">
            {phone && !phoneVerified ? (
              <Link
                href="/profile/verify-phone"
                className="flex items-start gap-2.5 px-3.5 py-3 transition-colors hover:bg-surface-2"
              >
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] text-warning-ink">
                  <Phone aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-text">Verify your phone</span>
                  <span className="block text-xs text-text-2">
                    Confirm your number with a quick voice call.
                  </span>
                  <span className="mt-1 inline-block text-xs font-medium text-royal">Verify now</span>
                </span>
              </Link>
            ) : null}

            {!user.emailVerified ? (
              <div className="flex items-start gap-2.5 px-3.5 py-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] text-warning-ink">
                  <Mail aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-text">Verify your email</span>
                  <span className="block text-xs text-text-2">
                    Check your inbox for the verification link.
                  </span>
                </span>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {profile.supportEmail ? (
        <p className="px-1 text-xs text-text-2">
          Need help?{" "}
          <a
            href={`mailto:${profile.supportEmail}`}
            className="font-medium text-royal hover:underline"
          >
            {profile.supportEmail}
          </a>
        </p>
      ) : null}
    </div>
  );
}