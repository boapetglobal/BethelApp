"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function submitTestimonyAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Ftestimonies");

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const consent = formData.get("consent") === "on";

  if (title.length < 3 || body.length < 10) redirect("/testimonies?error=content");
  if (!consent) redirect("/testimonies?error=consent");

  const supabase = await createClient();
  if (!supabase) redirect("/testimonies?error=config");

  const anonymous = formData.get("isAnonymous") === "on";

  const { error } = await supabase.from("testimonies").insert({
    submitted_by: user.id,
    title,
    body,
    is_anonymous: anonymous,
    display_name: anonymous ? null : String(formData.get("displayName") ?? "").trim() || user.displayName,
    consent_to_publish: true,
    consent_at: new Date().toISOString(),
    status: "submitted",
  });

  if (error) redirect("/testimonies?error=save");

  revalidatePath("/testimonies");
  revalidatePath("/admin/testimonies");
  revalidatePath("/profile/testimonies");
  redirect("/profile/testimonies?submitted=1");
}
