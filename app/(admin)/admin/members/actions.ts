"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function grantRoleAction(formData: FormData): Promise<void> {
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "").slice(0, 40);
  const back = `/admin/members/${userId}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("role:grant")) redirect(`${back}?error=denied`);
  if (!UUID.test(userId) || !role) redirect(`${back}?error=invalid`);

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { error } = await supabase.rpc("admin_grant_role", {
    p_user: userId,
    p_role: role,
  });
  if (error) redirect(`${back}?error=save`);

  revalidatePath("/admin/members");
  revalidatePath(back);
  redirect(`${back}?saved=granted`);
}

export async function revokeRoleAction(formData: FormData): Promise<void> {
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "").slice(0, 40);
  const back = `/admin/members/${userId}`;

  const access = await getAdminAccess();
  if (access.status !== "ok") redirect(`/login?next=${encodeURIComponent(back)}`);
  if (!access.permissions.has("role:revoke")) redirect(`${back}?error=denied`);
  if (!UUID.test(userId) || !role) redirect(`${back}?error=invalid`);

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const { error } = await supabase.rpc("admin_revoke_role", {
    p_user: userId,
    p_role: role,
  });
  if (error) redirect(`${back}?error=save`);

  revalidatePath("/admin/members");
  revalidatePath(back);
  redirect(`${back}?saved=revoked`);
}
