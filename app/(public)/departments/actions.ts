"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import type { DepartmentMessage } from "@/lib/services/departments";
import { listDepartmentMessages } from "@/lib/services/departments";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function loginPath(slug: string) {
  return `/login?next=${encodeURIComponent(`/departments/${slug}`)}`;
}

export async function joinDepartmentAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const departmentId = String(formData.get("departmentId") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  const user = await getCurrentUser();
  if (!user) redirect(loginPath(slug));
  if (!UUID.test(departmentId)) redirect("/departments?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect(`/departments/${slug}?error=config`);

  // A previous "declined" row would collide with the primary key. Clearing it
  // lets the member ask again without exposing an update path to them.
  await supabase
    .from("department_members")
    .delete()
    .eq("department_id", departmentId)
    .eq("user_id", user.id)
    .eq("status", "declined");

  const { error } = await supabase.from("department_members").insert({
    department_id: departmentId,
    user_id: user.id,
    status: "pending",
    role: "member",
    note: note || null,
  });

  if (error) redirect(`/departments/${slug}?error=request`);

  revalidatePath("/departments");
  revalidatePath(`/departments/${slug}`);
  revalidatePath("/profile/departments");
  redirect(`/departments/${slug}?saved=requested`);
}

export async function leaveDepartmentAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const departmentId = String(formData.get("departmentId") ?? "");
  const source = String(formData.get("source") ?? "");

  const user = await getCurrentUser();
  if (!user) redirect(loginPath(slug));
  if (!UUID.test(departmentId)) redirect("/departments?error=invalid");

  const supabase = await createClient();
  if (!supabase) redirect(`/departments/${slug}?error=config`);

  const { error } = await supabase
    .from("department_members")
    .delete()
    .eq("department_id", departmentId)
    .eq("user_id", user.id);

  if (error) redirect(`/departments/${slug}?error=leave`);

  revalidatePath("/departments");
  revalidatePath(`/departments/${slug}`);
  revalidatePath("/profile/departments");
  redirect(source === "profile" ? "/profile/departments?saved=left" : `/departments/${slug}?saved=left`);
}

function mapMessage(row: Record<string, unknown>): DepartmentMessage {
  return {
    id: String(row.id),
    departmentId: String(row.department_id),
    authorId: (row.author_id as string | null) ?? null,
    authorName: String(row.author_name ?? "Member"),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

export async function sendDepartmentMessage(
  departmentId: string,
  body: string,
): Promise<{ ok: true; message: DepartmentMessage } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to post a message." };
  if (!UUID.test(departmentId)) return { ok: false, error: "Unknown department." };

  const text = body.trim();
  if (!text) return { ok: false, error: "Write a message first." };
  if (text.length > 2000) return { ok: false, error: "Keep messages under 2,000 characters." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Chat is unavailable right now." };

  const { data: membership } = await supabase
    .from("department_members")
    .select("status")
    .eq("department_id", departmentId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (membership?.status !== "active") {
    return { ok: false, error: "Only active department members can post." };
  }

  const { data: latest } = await supabase
    .from("department_messages")
    .select("created_at")
    .eq("department_id", departmentId)
    .eq("author_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latest?.created_at && Date.now() - new Date(latest.created_at).getTime() < 1500) {
    return { ok: false, error: "Please wait a moment before sending again." };
  }

  const { data, error } = await supabase
    .from("department_messages")
    .insert({ department_id: departmentId, author_id: user.id, body: text })
    .select("id, department_id, author_id, author_name, body, created_at")
    .single();

  if (error || !data) return { ok: false, error: "The message could not be sent." };
  return { ok: true, message: mapMessage(data as Record<string, unknown>) };
}

export async function loadDepartmentMessages(
  departmentId: string,
  after: string | null,
): Promise<{ ok: true; messages: DepartmentMessage[] } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to read the chat." };
  if (!UUID.test(departmentId)) return { ok: false, error: "Unknown department." };

  const messages = await listDepartmentMessages(departmentId, after);
  return { ok: true, messages };
}

export async function deleteDepartmentMessage(
  messageId: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in first." };
  if (!UUID.test(messageId)) return { ok: false, error: "Unknown message." };

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Chat is unavailable right now." };

  const { error } = await supabase.from("department_messages").delete().eq("id", messageId);
  if (error) return { ok: false, error: "You cannot delete that message." };
  return { ok: true };
}
