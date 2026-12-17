import "server-only";

const KUDISMS_BASE = "https://my.kudisms.net/api";

type KudiSmsSendResponse = {
  status?: string;
  error_code?: string;
  msg?: string;
  verification_id?: string;
};

type KudiSmsVerifyResponse = {
  status?: string;
  error_code?: string;
  msg?: string;
  verification_id?: string;
};

function getToken(): string | null {
  const token = process.env.KUDISMS_API_TOKEN?.trim();
  return token ? token : null;
}

export function isPhoneVerificationConfigured(): boolean {
  return Boolean(getToken());
}

export function normalizePhoneNumber(phone: string): string {
  // KudiSMS expects numbers like 234703xxxxx (no leading +). Keep digits only.
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 11) {
    // Common NG local format 0XXXXXXXXXX -> 234XXXXXXXXXX
    return `234${digits.slice(1)}`;
  }
  if (digits.startsWith("234")) return digits;
  return digits;
}

export async function sendVoiceOtp(phone: string): Promise<
  | { ok: true; verificationId: string; message: string }
  | { ok: false; message: string }
> {
  const token = getToken();
  if (!token) return { ok: false, message: "Phone verification is not configured yet." };

  const recipient = normalizePhoneNumber(phone);
  if (recipient.length < 8) return { ok: false, message: "Enter a valid phone number." };

  // KudiSMS /sendotp requires `channel` and only parses JSON (or multipart)
  // bodies — form-urlencoded requests are seen as empty and fail with
  // "Missing parameter: channel".
  const payload = {
    token,
    recipients: recipient,
    channel: "voiceotp",
    otp_type: "NUMERIC",
    otp_length: "6",
    otp_duration: "10",
    otp_attempts: "3",
  };

  try {
    const res = await fetch(`${KUDISMS_BASE}/sendotp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as KudiSmsSendResponse | null;
    if (!res.ok || !data) {
      return { ok: false, message: "We could not place the verification call. Please try again." };
    }
    if (data.status !== "success" || !data.verification_id) {
      return {
        ok: false,
        message:
          data.msg?.trim() || "We could not place the verification call. Please check the number and try again.",
      };
    }

    return {
      ok: true,
      verificationId: data.verification_id,
      message: "We are calling your phone now. Listen for the 6-digit code.",
    };
  } catch {
    return { ok: false, message: "We could not place the verification call. Please try again." };
  }
}

export async function verifyVoiceOtp(
  verificationId: string,
  otp: string,
): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  const token = getToken();
  if (!token) return { ok: false, message: "Phone verification is not configured yet." };

  const body = JSON.stringify({
    token,
    verification_id: verificationId,
    otp: otp.trim(),
  });

  try {
    const res = await fetch(`${KUDISMS_BASE}/verifyotp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body,
      cache: "no-store",
    });

    const data = (await res.json().catch(() => null)) as KudiSmsVerifyResponse | null;
    if (!res.ok || !data) {
      return { ok: false, message: "We could not confirm that code. Please try again." };
    }
    if (data.status !== "success") {
      return {
        ok: false,
        message: data.msg?.trim() || "That code was not accepted. Please try again.",
      };
    }

    return { ok: true, message: "Your phone number has been verified." };
  } catch {
    return { ok: false, message: "We could not confirm that code. Please try again." };
  }
}
