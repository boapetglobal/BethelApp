import type { Metadata } from "next";
import Link from "next/link";

import { PhoneVerificationForm } from "@/components/profile/phone-verification-form";
import { Notice } from "@/components/ui/notice";
import { requireUser } from "@/lib/auth/session";
import { isPhoneVerificationConfigured } from "@/lib/services/kudisms";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verify phone number" };
export const dynamic = "force-dynamic";

export default async function VerifyPhonePage() {
  const user = await requireUser("/profile/verify-phone");

  const supabase = await createClient();
  const { data: profile } = supabase
    ? await supabase
        .from("profiles")
        .select("phone, phone_verified")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const phone = (profile?.phone as string | null) ?? null;
  const verified = Boolean(profile?.phone_verified);
  const configured = isPhoneVerificationConfigured();

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/profile/settings" className="font-medium text-royal hover:underline">
          Account settings
        </Link>
      </nav>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Verify your phone number</h1>
        <p className="mt-1 text-sm text-text-2">
          We confirm your number with a quick voice call. Your number is used for pastoral follow-up when you request an appointment.
        </p>
      </header>

      {!configured ? (
        <Notice tone="info" title="Setup needed">
          <p>Phone verification will be available once the church’s KudiSMS voice OTP service is connected.</p>
        </Notice>
      ) : null}

      <PhoneVerificationForm phone={phone} verified={verified} configured={configured} />
    </div>
  );
}
