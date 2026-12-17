"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { issueOfficeVerificationCode } from "@/lib/services/office-verification";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OfficeCodeState =
  | { status: "idle" }
  | { status: "success"; code: string }
  | { status: "error"; message: string };

/**
 * Staff with `member:update` generate a short-lived office verification code
 * for a member whose phone could not be verified by voice call.
 */
export async function issueOfficePhoneCodeAction(
  _prev: OfficeCodeState,
  formData: FormData,
): Promise<OfficeCodeState> {
  void _prev;
  const access = await getAdminAccess();
  if (access.status !== "ok") {
    return { status: "error", message: "Sign in with a staff account to issue codes." };
  }
  if (!access.permissions.has("member:update")) {
    return { status: "error", message: "Your role is not allowed to verify member phone numbers." };
  }

  const userId = String(formData.get("userId") ?? "");
  if (!UUID.test(userId)) {
    return { status: "error", message: "That member could not be found." };
  }

  const result = await issueOfficeVerificationCode(userId, access.user.id);
  if (!result.ok) return { status: "error", message: result.message };

  revalidatePath(`/admin/members/${userId}`);
  return { status: "success", code: result.code };
}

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
