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
