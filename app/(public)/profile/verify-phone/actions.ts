"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { classifyDeliveryStatus, type DeliveryOutcome } from "@/lib/services/kudisms-webhook";
import {
  isPhoneVerificationConfigured,
  normalizePhoneNumber,
  sendVoiceOtp,
  verifyVoiceOtp,
} from "@/lib/services/kudisms";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyOfficeCode } from "@/lib/services/office-verification";

export type PhoneOtpState = {
  status: "idle" | "error" | "success";
  message?: string;
  verificationSent?: boolean;
};

export type PhoneDeliveryState = {
  status: "idle" | DeliveryOutcome;
  detail?: string;
};

const otpSchema = z.object({
  otp: z.string().trim().regex(/^\d{4,8}$/, "Enter the 6-digit verification code."),
});

async function getOwnPhone() {
  const user = await getCurrentUser();
  if (!user) return { user: null as null, phone: null as string | null, verified: false, verificationId: null as string | null };

  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  if (!supabase) return { user, phone: null, verified: false, verificationId: null };

  const { data, error } = await supabase
    .from("profiles")
    .select("phone, phone_verified, phone_verification_id")
    .eq("id", user.id)
    .maybeSingle();

  // Backward-compatible if migration has not been applied yet.
  if (error) {
    const fallback = await supabase.from("profiles").select("phone").eq("id", user.id).maybeSingle();
    return {
      user,
      phone: (fallback.data?.phone as string | null) ?? null,
      verified: false,
      verificationId: null,
    };
  }

  return {
    user,
    phone: (data?.phone as string | null) ?? null,
    verified: Boolean(data?.phone_verified),
    verificationId: (data?.phone_verification_id as string | null) ?? null,
  };
}

export async function sendPhoneVerificationOtp(
  _prev: PhoneOtpState,
  _formData: FormData,
): Promise<PhoneOtpState> {
  void _prev;
  void _formData;
  const { user, phone, verified } = await getOwnPhone();
  if (!user) return { status: "error", message: "Sign in first." };
  if (!phone) return { status: "error", message: "Add a phone number in Account settings first." };
  if (verified) return { status: "success", message: "Your phone number is already verified." };

  if (!isPhoneVerificationConfigured()) {
    return { status: "error", message: "Phone verification is not configured yet. Please contact the church office." };
  }

  // Simple cooldown: 60 seconds
  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  if (!supabase) return { status: "error", message: "Not configured." };

  const { data: row } = await supabase
    .from("profiles")
    .select("phone_otp_sent_at")
    .eq("id", user.id)
    .maybeSingle();
  const lastSent = row?.phone_otp_sent_at ? new Date(String(row.phone_otp_sent_at)).getTime() : 0;
  if (lastSent && Date.now() - lastSent < 60_000) {
    return { status: "error", message: "Please wait a moment before requesting another call.", verificationSent: true };
  }

  const result = await sendVoiceOtp(phone);
  if (!result.ok) {
    return { status: "error", message: result.message };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      phone_verification_id: result.verificationId,
      phone_otp_sent_at: new Date().toISOString(),
      phone_verified: false,
    })
    .eq("id", user.id);

  if (error) {
    return { status: "error", message: "Phone verification is not available yet. Please try again after the latest update is applied." };
  }

  // A new voice call supersedes any office-issued code. Ignore errors when the
  // office-code table has not been migrated yet.
  await supabase
    .from("phone_office_verifications")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("used_at", null);

  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  return { status: "success", message: result.message, verificationSent: true };
}

/**
 * Reads the latest KudiSMS delivery callback for the current user's phone so
 * the form can tell the member when a voice call could not be connected.
 */
export async function checkPhoneCallDelivery(): Promise<PhoneDeliveryState> {
  const user = await getCurrentUser();
  if (!user) return { status: "idle" };

  const supabase = createAdminClient();
  if (!supabase) return { status: "idle" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("phone, phone_verified, phone_otp_sent_at")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) return { status: "idle" };
  if (profile.phone_verified) return { status: "delivered" };

  const phone = typeof profile.phone === "string" ? profile.phone : null;
  const sentAt = typeof profile.phone_otp_sent_at === "string" ? profile.phone_otp_sent_at : null;
  if (!phone || !sentAt) return { status: "idle" };

  const recipient = normalizePhoneNumber(phone);
  const since = new Date(new Date(sentAt).getTime() - 2_000).toISOString();

  const { data: events, error } = await supabase
    .from("kudisms_delivery_events")
    .select("status, description")
    .eq("recipient", recipient)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);

  // If the diagnostics table has not been migrated yet, keep the form neutral.
  if (error || !events || events.length === 0) return { status: "pending" };

  const event = events[0] as { status: string | null; description: string | null };
  return {
    status: classifyDeliveryStatus(event.status),
    detail: event.description ?? undefined,
  };
}

export async function confirmPhoneVerificationOtp(
  _prev: PhoneOtpState,
  formData: FormData,
): Promise<PhoneOtpState> {
  const { user, phone, verificationId } = await getOwnPhone();
  if (!user) return { status: "error", message: "Sign in first." };
  if (!phone) return { status: "error", message: "Add a phone number in Account settings first." };

  const parsed = otpSchema.safeParse({ otp: formData.get("otp") });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Enter the 6-digit verification code.",
      verificationSent: true,
    };
  }

  // Fallback: a code issued in person by the church office under Admin → Members.
  const officeResult = await verifyOfficeCode(user.id, phone, parsed.data.otp);
  if (officeResult.status === "verified") {
    revalidatePath("/profile");
    revalidatePath("/profile/settings");
    revalidatePath("/profile/verify-phone");
    return { status: "success", message: "Phone number verified. Thank you.", verificationSent: true };
  }
  if (officeResult.status === "invalid") {
    return { status: "error", message: officeResult.message, verificationSent: true };
  }

  if (!verificationId) {
    return {
      status: "error",
      message: "Enter the code given by the church office, or request a verification call first.",
      verificationSent: false,
    };
  }

  if (!isPhoneVerificationConfigured()) {
    return { status: "error", message: "Phone verification is not configured yet. Please contact the church office.", verificationSent: true };
  }

  const result = await verifyVoiceOtp(verificationId, parsed.data.otp);
  if (!result.ok) {
    return { status: "error", message: result.message, verificationSent: true };
  }

  const admin = createAdminClient();
  const supabase = admin ?? (await createClient());
  if (!supabase) return { status: "error", message: "Not configured.", verificationSent: true };

  const { error } = await supabase
    .from("profiles")
    .update({
      phone_verified: true,
      phone_verified_at: new Date().toISOString(),
      phone_verification_id: null,
    })
    .eq("id", user.id);

  if (error) {
    return { status: "error", message: "The code was accepted, but we could not save your verification. Please try again.", verificationSent: true };
  }

  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  revalidatePath("/profile/verify-phone");
  return { status: "success", message: "Phone number verified. Thank you.", verificationSent: true };
}
