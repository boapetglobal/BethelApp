"use server";

import { revalidatePath } from "next/cache";

import { toggleBookmark } from "@/lib/services/devotionals";

export async function toggleBookmarkAction(devotionalId: string) {
  const result = await toggleBookmark(devotionalId);
  if (!result.ok) return { error: result.error };

  revalidatePath("/profile");
  return { bookmarked: result.data.bookmarked };
}
