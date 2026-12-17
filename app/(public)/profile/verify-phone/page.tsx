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
          We confirm your number with a quick voice call. If a call cannot reach you, the church
          office can give you a 6-digit code to enter instead. Your number is used for pastoral
          follow-up when you request an appointment.
        </p>
      </header>

      {!configured ? (
        <Notice tone="info" title="Voice calls need setup">
          <p>
            Voice verification calls are not available right now. A code issued by the church
            office still works below.
          </p>
        </Notice>
      ) : null}

      <PhoneVerificationForm phone={phone} verified={verified} configured={configured} />
    </div>
  );
}
