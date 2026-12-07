"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SettingsState = { status: "idle" | "error" | "success"; message?: string };

const schema = z.object({
  displayName: z.string().trim().min(2, "Enter your name").max(80),
  phone: z
    .string()
    .trim()
    .min(6, "Enter a phone number")
    .max(32, "That phone number is too long")
    .regex(/^[+0-9 ()-]{6,32}$/, "Enter a valid phone number"),
});

export async function updateProfile(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Sign in first." };

  const parsed = schema.safeParse({
    displayName: formData.get("displayName"),
    phone: formData.get("phone") ?? "",
  });

  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the fields." };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "Not configured." };

  const admin = createAdminClient();
  const db = admin ?? supabase;

  const { data: existing } = await db
    .from("profiles")
    .select("phone, phone_verified")
    .eq("id", user.id)
    .maybeSingle();

  const nextPhone = parsed.data.phone;
  const phoneChanged = (existing?.phone ?? null) !== nextPhone;

  const update: Record<string, unknown> = {
    display_name: parsed.data.displayName,
    phone: nextPhone,
  };

  if (phoneChanged) {
    update.phone_verified = false;
    update.phone_verified_at = null;
    update.phone_verification_id = null;
  }

  let { error } = await db.from("profiles").update(update).eq("id", user.id);

  // Backward-compatible if phone verification columns have not been migrated yet.
  if (error && phoneChanged) {
    const retry = await db
      .from("profiles")
      .update({ display_name: parsed.data.displayName, phone: nextPhone })
      .eq("id", user.id);
    error = retry.error;
  }

  if (error) return { status: "error", message: "Could not save your profile." };

  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  revalidatePath("/profile/verify-phone");
  return {
    status: "success",
    message: phoneChanged
      ? "Profile updated. Please verify your new phone number."
      : "Profile updated.",
  };
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (String(formData.get("confirm") ?? "").trim() !== "DELETE") {
    redirect("/profile/settings?error=confirm");
  }

  const supabase = await createClient();
  if (!supabase) redirect("/profile/settings?error=config");

  const uid = user.id;

  // Remove records the member owns. Prayer requests are anonymised rather than
  // deleted because the church has a legitimate record of its own pastoral work;
  // published testimonies and giving records have retention obligations.
  await Promise.all([
    supabase.from("personal_prayer_entries").delete().eq("user_id", uid),
    supabase.from("bible_notes").delete().eq("user_id", uid),
    supabase.from("bible_highlights").delete().eq("user_id", uid),
    supabase.from("bible_bookmarks").delete().eq("user_id", uid),
    supabase.from("bible_reading_history").delete().eq("user_id", uid),
    supabase.from("user_lesson_progress").delete().eq("user_id", uid),
    supabase.from("media_progress").delete().eq("user_id", uid),
    supabase.from("devotional_bookmarks").delete().eq("user_id", uid),
    supabase
      .from("church_prayer_requests")
      .update({ is_anonymous: true, contact_name: null, contact_email: null, contact_phone: null })
      .eq("submitted_by", uid),
  ]);

  await supabase
    .from("profiles")
    .update({
      display_name: "Deleted member",
      email: null,
      phone: null,
      avatar_url: null,
      deleted_at: new Date().toISOString(),
    })
    .eq("id", uid);

  await supabase.auth.signOut();
  redirect("/?deleted=1");
}

export async function updateAvatar(url: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in again." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Not configured." };

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", user.id);

  if (error) return { ok: false, error: "Could not save your photo." };

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  return { ok: true };
}
