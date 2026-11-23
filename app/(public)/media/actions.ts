"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/** Fire-and-forget progress save. Guests are ignored, not errored. */
export async function saveListeningProgress(
  sermonId: string,
  positionSeconds: number,
  durationSeconds: number | null,
): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const supabase = await createClient();
  if (!supabase) return;

  const position = Math.max(0, Math.floor(positionSeconds));
  if (!Number.isFinite(position)) return;

  await supabase.from("media_progress").upsert(
    {
      user_id: user.id,
      sermon_id: sermonId,
      position_seconds: position,
      duration_seconds:
        durationSeconds && Number.isFinite(durationSeconds)
          ? Math.floor(durationSeconds)
          : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,sermon_id" },
  );

  revalidatePath("/profile");
}
