import type { Metadata } from "next";
import Link from "next/link";

import { SettingsForm } from "@/components/profile/settings-form";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser("/profile/settings");

  const supabase = await createClient();
  const { data: profile } = supabase
    ? await supabase.from("profiles").select("display_name, phone").eq("id", user.id).maybeSingle()
    : { data: null };

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/profile" className="font-medium text-royal hover:underline">
          Profile
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Account settings</h1>
        <p className="mt-1 text-sm text-text-2">
          Your email address is used for sign-in and cannot be changed here.
        </p>
      </header>

      <SettingsForm
        initialName={profile?.display_name ?? user.displayName}
        initialPhone={(profile?.phone as string | null) ?? ""}
        email={user.email ?? ""}
      />

      <section className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Appearance</h2>
        <p className="text-sm text-text-2">
          Use the sun/moon button in the header to switch between day and night mode. The choice is
          remembered on this device.
        </p>
      </section>

      <Notice tone="info" title="Data and privacy">
        <p>
          Your prayer journal and Bible notes are private to you. Account export and deletion arrive
          with the privacy tools; until then, contact the church office to request either.
        </p>
      </Notice>
    </div>
  );
}
