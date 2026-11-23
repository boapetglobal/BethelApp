"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getAdminAccess } from "@/lib/auth/session";
import type { Permission } from "@/lib/permissions";
import {
  saveDevotional,
  setDevotionalStatus,
  type PublishAction,
} from "@/lib/services/devotionals";
import {
  devotionalInputSchema,
  formErrors,
  scheduleSchema,
  type FormState,
} from "@/lib/validation/devotional";

async function authorise(permission: Permission): Promise<string | null> {
  const access = await getAdminAccess();
  if (access.status !== "ok") return "You do not have administrative access.";
  if (!access.permissions.has(permission)) return "Your role does not allow that action.";
  return null;
}

function revalidateDevotional(date?: string) {
  revalidatePath("/");
  revalidatePath("/devotional");
  if (date) revalidatePath(`/devotional/${date}`);
  revalidatePath("/admin/devotionals");
}

export async function saveDevotionalAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const isUpdate = Boolean(formData.get("id"));
  const denial = await authorise(isUpdate ? "devotional:update" : "devotional:create");
  if (denial) return { status: "error", message: denial };

  const access = await getAdminAccess();
  if (access.status !== "ok") return { status: "error", message: "Not authorised." };

  let contentJson: unknown;
  try {
    contentJson = JSON.parse(String(formData.get("contentJson") ?? "{}"));
  } catch {
    return { status: "error", message: "The devotional body is malformed." };
  }

  const parsed = devotionalInputSchema.safeParse({
    title: formData.get("title"),
    devotionalDate: formData.get("devotionalDate"),
    categoryId: formData.get("categoryId") || null,
    scriptureReference: formData.get("scriptureReference") ?? "",
    scriptureText: formData.get("scriptureText") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    reflection: formData.get("reflection") ?? "",
    prayer: formData.get("prayer") ?? "",
    application: formData.get("application") ?? "",
    authorName: formData.get("authorName") ?? "",
    featuredImageUrl: formData.get("featuredImageUrl") ?? "",
    audioUrl: formData.get("audioUrl") ?? "",
    contentJson,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Check the highlighted fields.",
      fieldErrors: formErrors(parsed.error),
    };
  }

  const id = String(formData.get("id") ?? "");
  const result = await saveDevotional(parsed.data, { id: access.user.id }, id || undefined);

  if (!result.ok) return { status: "error", message: result.error };

  revalidateDevotional(parsed.data.devotionalDate);
  redirect(`/admin/devotionals/${result.data.id}?saved=1`);
}

export async function setStatusAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const action = String(formData.get("action") ?? "") as PublishAction;
  const permission: Permission =
    action === "publish" || action === "schedule"
      ? "devotional:publish"
      : action === "archive"
        ? "devotional:archive"
        : "devotional:update";

  const denial = await authorise(permission);
  if (denial) return { status: "error", message: denial };

  const access = await getAdminAccess();
  if (access.status !== "ok") return { status: "error", message: "Not authorised." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { status: "error", message: "Missing devotional reference." };

  let schedule: { date: string; time: string } | undefined;
  if (action === "schedule") {
    const parsedSchedule = scheduleSchema.safeParse({
      devotionalDate: formData.get("scheduledDate"),
      time: formData.get("scheduledTime") ?? "00:00",
    });
    if (!parsedSchedule.success) {
      return {
        status: "error",
        message: "Choose a valid publication date and time.",
        fieldErrors: formErrors(parsedSchedule.error),
      };
    }
    schedule = { date: parsedSchedule.data.devotionalDate, time: parsedSchedule.data.time };
  }

  const result = await setDevotionalStatus(id, action, { id: access.user.id }, schedule);

  if (!result.ok) return { status: "error", message: result.error };

  revalidateDevotional(String(formData.get("devotionalDate") ?? ""));
  redirect(`/admin/devotionals/${id}?status=${action}`);
}
