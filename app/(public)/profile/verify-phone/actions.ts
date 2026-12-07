"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { sendVoiceOtp, verifyVoiceOtp, isPhoneVerificationConfigured } from "@/lib/services/kudisms";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type PhoneOtpState = {
  status: "idle" | "error" | "success";
  message?: string;
  verificationSent?: boolean;
};

const otpSchema = z.object({
  otp: z.string().trim().regex(/^\d{4,8}$/, "Enter the code you heard on the call."),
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

  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  return { status: "success", message: result.message, verificationSent: true };
}

export async function confirmPhoneVerificationOtp(
  _prev: PhoneOtpState,
  formData: FormData,
): Promise<PhoneOtpState> {
  const { user, verificationId } = await getOwnPhone();
  if (!user) return { status: "error", message: "Sign in first." };

  const parsed = otpSchema.safeParse({ otp: formData.get("otp") });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Enter the code you heard on the call.",
      verificationSent: true,
    };
  }

  if (!verificationId) {
    return { status: "error", message: "Request a verification call first.", verificationSent: false };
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
