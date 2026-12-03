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

  const audioPath = String(formData.get("audioPath") ?? "").trim();
  const audioMime = String(formData.get("audioMimeType") ?? "")
    .split(";")[0]
    ?.trim();
  const audioDuration = Number(formData.get("audioDuration") ?? 0);
  const hasAudio = Boolean(audioPath);

  const back = "/testimonies/submit";
  if (title.length < 3) redirect(`${back}?error=content`);
  if (!hasAudio && body.length < 10) redirect(`${back}?error=content`);
  if (!consent) redirect(`${back}?error=consent`);

  if (hasAudio) {
    const allowedMime = new Set([
      "audio/webm",
      "audio/mp4",
      "audio/mpeg",
      "audio/ogg",
      "audio/wav",
      "audio/x-m4a",
      "audio/aac",
    ]);
    if (
      !audioPath.startsWith(`${user.id}/`) ||
      !/\.(webm|m4a|mp4|mp3|ogg|wav)$/i.test(audioPath) ||
      !audioMime ||
      !allowedMime.has(audioMime)
    ) {
      redirect(`${back}?error=audio`);
    }
    if (
      !Number.isInteger(audioDuration) ||
      audioDuration < 1 ||
      audioDuration > 180
    ) {
      redirect(`${back}?error=duration`);
    }
  }

  const supabase = await createClient();
  if (!supabase) redirect(`${back}?error=config`);

  const anonymous = formData.get("isAnonymous") === "on";

  const { error } = await supabase.from("testimonies").insert({
    submitted_by: user.id,
    title,
    body: hasAudio && body.length < 10 ? null : body,
    is_anonymous: anonymous,
    display_name: anonymous ? null : String(formData.get("displayName") ?? "").trim() || user.displayName,
    consent_to_publish: true,
    consent_at: new Date().toISOString(),
    status: "submitted",
    audio_path: hasAudio ? audioPath : null,
    audio_duration_seconds: hasAudio ? audioDuration : null,
    audio_mime_type: hasAudio ? audioMime : null,
  });

  if (error) redirect(`${back}?error=save`);

  revalidatePath("/testimonies");
  revalidatePath("/admin/testimonies");
  revalidatePath("/profile/testimonies");
  redirect("/profile/testimonies?submitted=1");
}
