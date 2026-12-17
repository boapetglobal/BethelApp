import "server-only";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

import { normalizePhoneNumber } from "@/lib/services/kudisms";
import { createAdminClient } from "@/lib/supabase/admin";

const CODE_TTL_MS = 15 * 60_000;
const MAX_ATTEMPTS = 5;
const CODE_LENGTH = 6;

function getSecret(): string | null {
  const secret =
    process.env.PHONE_OFFICE_CODE_SECRET?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return secret || null;
}

/** HMAC ties the code to the member, their phone number and a server secret. */
export function hashOfficeCode(userId: string, phone: string, code: string): string {
  const secret = getSecret();
  if (!secret) throw new Error("Office verification secret is not configured.");
  return createHmac("sha256", secret)
    .update(`phone-office:${userId}:${normalizePhoneNumber(phone)}:${code.trim()}`)
    .digest("hex");
}

export type IssueOfficeCodeResult =
  | { ok: true; code: string; expiresAt: string }
  | { ok: false; message: string };

/**
 * Issues a fresh 6-digit code for a member, invalidating any earlier unused
 * code and any pending voice verification. Caller must have checked that the
 * staff member holds `member:update`.
 */
export async function issueOfficeVerificationCode(
  userId: string,
  actorId: string,
): Promise<IssueOfficeCodeResult> {
  const secret = getSecret();
  const supabase = createAdminClient();
  if (!secret || !supabase) {
    return { ok: false, message: "Office phone verification is not configured." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("phone, phone_verified")
    .eq("id", userId)
    .maybeSingle();

  if (profileError || !profile) {
    return { ok: false, message: "That member could not be found." };
  }
  if (profile.phone_verified) {
    return { ok: false, message: "This member's phone number is already verified." };
  }

  const phone = typeof profile.phone === "string" ? profile.phone.trim() : "";
  const normalized = normalizePhoneNumber(phone);
  if (!phone || normalized.length < 10) {
    return { ok: false, message: "This member does not have a valid phone number on file." };
  }

  const code = String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
  const expiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();

  // Only the newest code is valid.
  await supabase
    .from("phone_office_verifications")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("used_at", null);

  const { error: insertError } = await supabase.from("phone_office_verifications").insert({
    user_id: userId,
    phone: normalized,
    code_hash: hashOfficeCode(userId, normalized, code),
    expires_at: expiresAt,
    created_by: actorId,
  });

  if (insertError) {
    return { ok: false, message: "Could not create a verification code. Please try again." };
  }

  // An office code supersedes any pending voice verification.
  await supabase.from("profiles").update({ phone_verification_id: null }).eq("id", userId);

  await supabase.from("audit_logs").insert({
    actor_id: actorId,
    action: "member.phone_office_code",
    entity_type: "profile",
    entity_id: userId,
    diff: { expires_at: expiresAt },
  });

  return { ok: true, code, expiresAt };
}

export type VerifyOfficeCodeResult =
  | { status: "verified" }
  | { status: "invalid"; message: string }
  | { status: "none" }
  | { status: "error" };

/**
 * Checks a member-entered office code. Returns "none" when no pending office
 * code exists so the caller can fall back to the voice OTP path.
 */
export async function verifyOfficeCode(
  userId: string,
  phone: string,
  code: string,
): Promise<VerifyOfficeCodeResult> {
  const secret = getSecret();
  const supabase = createAdminClient();
  if (!secret || !supabase) return { status: "error" };

  const { data: row, error } = await supabase
    .from("phone_office_verifications")
    .select("id, phone, code_hash, attempts, expires_at")
    .eq("user_id", userId)
    .is("used_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Table not migrated yet or no pending code.
  if (error || !row) return { status: "none" };

  if (String(row.phone) !== normalizePhoneNumber(phone)) {
    return {
      status: "invalid",
      message:
        "That office code was issued for a different phone number. Please ask the church office for a new code.",
    };
  }

  if (new Date(String(row.expires_at)).getTime() <= Date.now()) {
    return {
      status: "invalid",
      message:
        "That office code has expired. Please ask the church office for a new code, or request a verification call.",
    };
  }

  const attempts = Number(row.attempts ?? 0);
  if (attempts >= MAX_ATTEMPTS) {
    return {
      status: "invalid",
      message: "Too many incorrect attempts. Please ask the church office for a new code.",
    };
  }

  const expected = hashOfficeCode(userId, phone, code);
  const stored = Buffer.from(String(row.code_hash), "hex");
  const candidate = Buffer.from(expected, "hex");
  const matches = stored.length === candidate.length && timingSafeEqual(stored, candidate);

  if (!matches) {
    const nextAttempts = attempts + 1;
    await supabase
      .from("phone_office_verifications")
      .update({ attempts: nextAttempts })
      .eq("id", row.id);
    const remaining = Math.max(0, MAX_ATTEMPTS - nextAttempts);
    if (remaining === 0) {
      return {
        status: "invalid",
        message: "Too many incorrect attempts. Please ask the church office for a new code.",
      };
    }
    return {
      status: "invalid",
      message: `That code is not correct. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} left.`,
    };
  }

  const usedAt = new Date().toISOString();
  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      phone_verified: true,
      phone_verified_at: usedAt,
      phone_verification_id: null,
    })
    .eq("id", userId);

  if (profileError) return { status: "error" };

  await supabase
    .from("phone_office_verifications")
    .update({ used_at: usedAt })
    .eq("id", row.id);

  await supabase.from("audit_logs").insert({
    actor_id: userId,
    action: "member.phone_office_verified",
    entity_type: "profile",
    entity_id: userId,
    diff: { verified_via: "office_code" },
  });

  return { status: "verified" };
}

export async function getMemberPhoneStatus(userId: string): Promise<{
  phoneVerified: boolean;
  phoneVerifiedAt: string | null;
}> {
  const supabase = createAdminClient();
  if (!supabase) return { phoneVerified: false, phoneVerifiedAt: null };

  const { data } = await supabase
    .from("profiles")
    .select("phone_verified, phone_verified_at")
    .eq("id", userId)
    .maybeSingle();

  return {
    phoneVerified: Boolean(data?.phone_verified),
    phoneVerifiedAt: typeof data?.phone_verified_at === "string" ? data.phone_verified_at : null,
  };
}
