"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { fieldErrorsFrom, journalSchema, requestSchema, type FormState } from "@/lib/validation/prayer";

export async function createJournalEntry(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "The database is not configured." };

  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Sign in to keep a prayer journal." };

  const parsed = journalSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body") ?? "",
    categoryId: formData.get("categoryId") || null,
  });
  if (!parsed.success) {
    return { status: "error", message: "Check the fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const { error } = await supabase.from("personal_prayer_entries").insert({
    user_id: user.id,
    title: parsed.data.title,
    body: parsed.data.body,
    category_id: parsed.data.categoryId,
  });

  if (error) return { status: "error", message: "Could not save that prayer." };

  revalidatePath("/prayer");
  return { status: "success", message: "Saved to your private journal." };
}

export async function markAnswered(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!supabase || !user) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase
    .from("personal_prayer_entries")
    .update({ answered_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  revalidatePath("/prayer");
}

export async function submitPrayerRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "The database is not configured." };

  // Honeypot: a real person never fills a hidden field. Pretend success so a
  // bot learns nothing, and store nothing.
  if (String(formData.get("company") ?? "").trim().length > 0) {
    return { status: "success", message: "Your request has been sent to the prayer team." };
  }

  const parsed = requestSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    categoryId: formData.get("categoryId") || null,
    isAnonymous: formData.get("isAnonymous") === "on",
    isConfidential: formData.get("isConfidential") === "on",
    wantsFollowUp: formData.get("wantsFollowUp") === "on",
    contactName: formData.get("contactName") ?? "",
    contactEmail: formData.get("contactEmail") ?? "",
    consent: formData.get("consent") === "on",
  });

  if (!parsed.success) {
    return { status: "error", message: "Check the fields.", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const user = await getCurrentUser();

  const { error } = await supabase.from("church_prayer_requests").insert({
    submitted_by: parsed.data.isAnonymous ? null : (user?.id ?? null),
    title: parsed.data.title,
    body: parsed.data.body,
    category_id: parsed.data.categoryId,
    is_anonymous: parsed.data.isAnonymous,
    is_confidential: parsed.data.isConfidential,
    wants_follow_up: parsed.data.wantsFollowUp,
    contact_name: parsed.data.contactName || null,
    contact_email: parsed.data.contactEmail || null,
    consent_given: true,
    consent_at: new Date().toISOString(),
  });

  if (error) return { status: "error", message: "Could not send that request. Please try again." };

  revalidatePath("/prayer");
  return { status: "success", message: "Your request has been sent to the prayer team." };
}
