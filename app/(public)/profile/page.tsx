import type { Metadata } from "next";
import Link from "next/link";
import { BookMarked, ChevronRight, Download, Settings, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

const ROWS = [
  { label: "Bookmarks", description: "Saved devotionals and verses", icon: BookMarked, phase: 2 },
  { label: "Downloads", description: "Offline content and storage", icon: Download, phase: 5 },
  { label: "Settings", description: "Name, phone and appearance", icon: Settings, phase: null },
  { label: "Privacy", description: "Export or delete your data", icon: ShieldCheck, phase: 8 },
];

export default async function ProfilePage() {
  const user = await getCurrentUser();
  const configured = isSupabaseConfigured();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl tracking-tight text-text">Profile</h1>

      {user ? (
        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-navy text-lg font-semibold text-white">
              {initials(user.displayName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-text">{user.displayName}</p>
              <p className="truncate text-sm text-text-2">{user.email}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="success">Signed in</Badge>
                <Badge tone={user.emailVerified ? "success" : "warning"}>
                  {user.emailVerified ? "Email verified" : "Email not verified"}
                </Badge>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <Notice
          tone="setup"
          title={configured ? "You are browsing as a guest" : "Sign-in is not configured yet"}
        >
          <p>
            {configured
              ? "Public content is open to everyone. Sign in to keep a prayer journal, save bookmarks and track reading progress."
              : "Add your Supabase URL and anon key to .env.local to enable accounts. Guest access to public content stays available either way."}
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

      <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
        {ROWS.map((row) => {
          const Icon = row.icon;
          return (
            <li key={row.label} className="flex items-center gap-3 px-4 py-3.5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-2">
                <Icon aria-hidden="true" className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                {row.phase ? (
                  <>
                    <p className="text-sm font-medium text-text">{row.label}</p>
                    <p className="text-xs text-text-2">{row.description}</p>
                  </>
                ) : (
                  <Link href="/profile/settings" className="block">
                    <p className="text-sm font-medium text-text">{row.label}</p>
                    <p className="text-xs text-text-2">{row.description}</p>
                  </Link>
                )}
              </div>
              {row.phase ? <Badge tone="phase">Phase {row.phase}</Badge> : null}
              <ChevronRight aria-hidden="true" className="size-4 text-text-2" />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
