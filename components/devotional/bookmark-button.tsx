"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { toggleBookmarkAction } from "@/app/(public)/devotional/actions";

export function BookmarkButton({
  devotionalId,
  initialBookmarked,
  signedIn,
}: {
  devotionalId: string;
  initialBookmarked: boolean;
  signedIn: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!signedIn) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border-strong px-3.5 text-sm text-text-2 hover:bg-surface-2"
      >
        <Bookmark aria-hidden="true" className="size-4" />
        Sign in to save
      </Link>
    );
  }

  const Icon = bookmarked ? BookmarkCheck : Bookmark;

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        aria-pressed={bookmarked}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await toggleBookmarkAction(devotionalId);
            if ("error" in result && result.error) setError(result.error);
            if ("bookmarked" in result && typeof result.bookmarked === "boolean") {
              setBookmarked(result.bookmarked);
            }
          })
        }
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border-strong px-3.5 text-sm text-text hover:bg-surface-2 disabled:opacity-60"
      >
        <Icon aria-hidden="true" className={bookmarked ? "size-4 text-royal" : "size-4"} />
        {bookmarked ? "Saved" : "Save"}
      </button>
      {error ? (
        <p role="alert" className="text-xs text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
