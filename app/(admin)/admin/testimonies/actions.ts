"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function decideTestimonyAction(formData: FormData): Promise<void> {
  const access = await getAdminAccess();
  if (access.status !== "ok") redirect("/admin/testimonies?error=denied");

  const decision = String(formData.get("decision") ?? "");
  const id = String(formData.get("id") ?? "");
  const allowed = access.permissions.has("testimony:publish");
  if (!id || !allowed) redirect("/admin/testimonies?error=denied");

  const supabase = await createClient();
  if (!supabase) redirect("/admin/testimonies?error=config");

  if (decision === "publish") {
    const { error } = await supabase
      .from("testimonies")
      .update({
        status: "published",
        published_at: new Date().toISOString(),
        reviewed_by: access.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) redirect("/admin/testimonies?error=save");
  } else if (decision === "reject") {
    const { error } = await supabase
      .from("testimonies")
      .update({
        status: "rejected",
        reviewed_by: access.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) redirect("/admin/testimonies?error=save");
  } else {
    redirect("/admin/testimonies?error=invalid");
  }

  revalidatePath("/testimonies");
  revalidatePath("/admin/testimonies");
  redirect(`/admin/testimonies?done=${decision}`);
}
