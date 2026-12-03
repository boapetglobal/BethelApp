"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { HOME_SECTION_KEYS } from "@/lib/services/settings";
import { createClient } from "@/lib/supabase/server";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function saveChurchProfileAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/settings");
  if (!access.permissions.has("settings:write")) redirect("/admin/settings?error=denied");

  const identity = String(formData.get("identity") ?? "").trim();
  const motto = String(formData.get("motto") ?? "").trim();
  const supportEmail = String(formData.get("supportEmail") ?? "").trim();

  if (
    identity.length < 2 ||
    identity.length > 80 ||
    motto.length < 2 ||
    motto.length > 120 ||
    (supportEmail.length > 0 && !EMAIL.test(supportEmail))
  ) {
    redirect("/admin/settings?error=invalid");
  }

  const supabase = await createClient();
  if (!supabase) redirect("/admin/settings?error=config");

  const rows = [
    { key: "church_identity", value: identity },
    { key: "church_motto", value: motto },
    { key: "support_email", value: supportEmail },
  ];

  const { error } = await supabase.from("app_settings").upsert(rows, { onConflict: "key" });
  if (error) redirect("/admin/settings?error=save");

  await supabase.rpc("record_audit", {
    action: "settings.profile",
    entity_type: "app_settings",
    entity_id: null,
    diff: { identity, motto, support_email: supportEmail },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=profile");
}

export async function saveHomeLayoutAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/login?next=/admin/settings");
  if (!access.permissions.has("home_blocks:write")) redirect("/admin/settings?error=denied");

  const value: Record<string, boolean> = {};
  for (const key of HOME_SECTION_KEYS) {
    value[key] = formData.get(key) === "on";
  }

  const supabase = await createClient();
  if (!supabase) redirect("/admin/settings?error=config");

  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: "home_sections", value }, { onConflict: "key" });
  if (error) redirect("/admin/settings?error=save");

  await supabase.rpc("record_audit", {
    action: "settings.home_layout",
    entity_type: "app_settings",
    entity_id: null,
    diff: value,
  });

  revalidatePath("/");
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=layout");
}
