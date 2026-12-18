"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import { STAFF_ROLES, type StaffRole } from "@/lib/permissions";
import { issueOfficeVerificationCode } from "@/lib/services/office-verification";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { fieldErrorsFrom, registerSchema } from "@/lib/validation/auth";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OfficeCodeState =
  | { status: "idle" }
  | { status: "success"; code: string }
  | { status: "error"; message: string };

export type CreateUserState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  userId?: string;
};

/**
 * Creates a confirmed auth user and its profile from the admin area. Staff
 * roles are assigned separately, and only by admins who hold `role:grant`.
 */
export async function createUserAction(
  _prev: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  void _prev;
  const access = await getAdminAccess();
  if (access.status !== "ok") {
    return { status: "error", message: "Sign in with a staff account to create accounts." };
  }
  if (!access.permissions.has("member:create")) {
    return { status: "error", message: "Your role is not allowed to create user accounts." };
  }

  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsFrom(parsed.error) };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { status: "error", message: "Account creation is not configured on this server." };
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      display_name: parsed.data.displayName,
      phone: parsed.data.phone,
    },
  });
  if (error || !data.user) {
    return {
      status: "error",
      message: "We could not create that account. Check the email address and try again.",
    };
  }
  const userId = data.user.id;

  // handle_new_user() seeds the profile from metadata but does not copy phone.
  const { error: phoneError } = await admin
    .from("profiles")
    .update({ phone: parsed.data.phone })
    .eq("id", userId);
  if (phoneError) {
    return {
      status: "error",
      userId,
      message: "Account created, but the phone number was not saved. Add it from the member page.",
    };
  }

  const requestedRole = String(formData.get("role") ?? "").trim();
  if (requestedRole && access.permissions.has("role:grant")) {
    if (!STAFF_ROLES.includes(requestedRole as StaffRole)) {
      return { status: "error", userId, message: "Account created, but the selected role was invalid." };
    }
    const supabase = await createClient();
    if (!supabase) {
      return { status: "error", userId, message: "Account created, but the role could not be assigned." };
    }
    const { error: grantError } = await supabase.rpc("admin_grant_role", {
      p_user: userId,
      p_role: requestedRole,
    });
    if (grantError) {
      return {
        status: "error",
        userId,
        message: "Account created, but the role could not be assigned. Grant it from the member page.",
      };
    }
  }

  const supabase = await createClient();
  if (supabase) {
    await supabase.rpc("record_audit", {
      action: "member.create",
      entity_type: "auth_user",
      entity_id: userId,
      diff: { email: parsed.data.email, display_name: parsed.data.displayName },
    });
  }

  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${userId}`);
  return { status: "success", userId, message: "Account created." };
}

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
