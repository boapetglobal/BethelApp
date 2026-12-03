"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleReadingDayAction(formData: FormData): Promise<void> {
  const planId = String(formData.get("planId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const dayNumber = Number(formData.get("dayNumber") ?? 0);

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/reading-plans/${slug}`)}`);
  if (!UUID.test(planId) || !Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 365) {
    redirect("/reading-plans?error=invalid");
  }

  const supabase = await createClient();
  if (!supabase) redirect(`/reading-plans/${slug}?error=config`);

  const { data: plan } = await supabase
    .from("reading_plans")
    .select("id")
    .eq("id", planId)
    .eq("status", "published")
    .maybeSingle();

  if (!plan) redirect("/reading-plans?error=invalid");

  const { data: existing } = await supabase
    .from("reading_plan_progress")
    .select("day_number")
    .eq("plan_id", planId)
    .eq("user_id", user.id)
    .eq("day_number", dayNumber)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("reading_plan_progress")
        .delete()
        .eq("plan_id", planId)
        .eq("user_id", user.id)
        .eq("day_number", dayNumber)
    : await supabase.from("reading_plan_progress").insert({
        plan_id: planId,
        user_id: user.id,
        day_number: dayNumber,
      });

  if (error) redirect(`/reading-plans/${slug}?error=save`);

  revalidatePath("/reading-plans");
  revalidatePath(`/reading-plans/${slug}`);
  redirect(`/reading-plans/${slug}`);
}
