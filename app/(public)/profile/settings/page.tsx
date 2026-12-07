import type { Metadata } from "next";
import Link from "next/link";

import { AvatarUpload } from "@/components/profile/avatar-upload";
import { SettingsForm } from "@/components/profile/settings-form";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/session";
import { deleteAccountAction } from "./actions";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser("/profile/settings");

  const supabase = await createClient();
  let profile: Record<string, unknown> | null = null;
  if (supabase) {
    const res = await supabase
      .from("profiles")
      .select("display_name, phone, avatar_url, phone_verified")
      .eq("id", user.id)
      .maybeSingle();
    if (!res.error) {
      profile = (res.data as Record<string, unknown> | null) ?? null;
    } else {
      const fallback = await supabase
        .from("profiles")
        .select("display_name, phone, avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      profile = (fallback.data as Record<string, unknown> | null) ?? null;
    }
  }

  const phone = (profile?.phone as string | null) ?? "";
  const phoneVerified = Boolean(profile?.phone_verified);

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/profile" className="font-medium text-royal hover:underline">
          Profile
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Account settings</h1>
        <p className="mt-1 text-sm text-text-2">
          Your email address is used for sign-in and cannot be changed here.
        </p>
      </header>

      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold text-text">Your photo</h2>
        <AvatarUpload initialUrl={(profile?.avatar_url as string | null) ?? null} />
      </div>

      <SettingsForm
        initialName={(profile?.display_name as string | null) ?? user.displayName}
        initialPhone={phone}
        email={user.email ?? ""}
      />

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Phone verification</h2>
            <p className="mt-1 text-sm text-text-2">
              {phone
                ? phoneVerified
                  ? `Verified (${phone}).`
                  : `Not verified yet (${phone}). We’ll confirm it with a quick voice call.`
                : "Add a phone number above, then verify it."}
            </p>
          </div>
          {phone && !phoneVerified ? (
            <Link
              href="/profile/verify-phone"
              className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-royal px-3 text-xs font-medium text-white hover:bg-royal-ink"
            >
              Verify
            </Link>
          ) : null}
        </div>
        {phone && phoneVerified ? (
          <p className="text-xs text-text-2">If you change your phone number, you’ll need to verify the new number.</p>
        ) : null}
      </section>

      <section className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Appearance</h2>
        <p className="text-sm text-text-2">
          Use the sun/moon button in the header to switch between day and night mode. The choice is
          remembered on this device.
        </p>
      </section>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Your data</h2>
        <p className="text-sm text-text-2">
          Download everything you own: journal, Bible notes and highlights, bookmarks, reading
          history, course progress, your prayer requests and testimonies.
        </p>
        <a
          href="/profile/settings/export"
          className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
        >
          Download my data (JSON)
        </a>
      </section>

      <section className="space-y-3 rounded-[var(--radius-lg)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-surface p-4">
        <h2 className="text-sm font-semibold text-danger-ink">Delete account</h2>
        <p className="text-sm leading-relaxed text-text-2">
          This removes your prayer journal, Bible notes and highlights, bookmarks, progress and
          reading history, and anonymises you on any prayer request you submitted. Your sign-in
          record is retained until the church office completes the deletion, because published
          testimonies and giving records have lawful retention requirements.
        </p>
        <form action={deleteAccountAction} className="space-y-2">
          <label htmlFor="confirm" className="block text-sm text-text">
            Type <span className="font-semibold">DELETE</span> to confirm
          </label>
          <Input id="confirm" name="confirm" required autoComplete="off" />
          <button
            type="submit"
            className="min-h-11 rounded-[var(--radius-md)] bg-danger px-4 text-sm font-medium text-white hover:bg-danger-ink"
          >
            Delete my account
          </button>
        </form>
      </section>
    </div>
  );
}
