"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";

export type SettingsState = { status: "idle" | "error" | "success"; message?: string };

const schema = z.object({
  displayName: z.string().trim().min(2, "Enter your name").max(80),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine((value) => value === "" || /^[+0-9 ()-]{6,32}$/.test(value), "Enter a valid phone number"),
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

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName, phone: parsed.data.phone || null })
    .eq("id", user.id);

  if (error) return { status: "error", message: "Could not save your profile." };

  revalidatePath("/profile");
  revalidatePath("/profile/settings");
  return { status: "success", message: "Profile updated." };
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
