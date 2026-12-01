"use client";

import { useState } from "react";

import type { Video } from "@/lib/youtube";

/**
 * Plays YouTube inline (privacy-enhanced domain) instead of sending members out
 * to the app. Selecting a thumbnail swaps the player; no navigation, no reload.
 */
export function YouTubePlayer({
  videos,
  compact = false,
}: {
  videos: Video[];
  compact?: boolean;
}) {
  const [active, setActive] = useState(videos[0]?.id ?? null);
  if (!active) return null;

  return (
    <div className="space-y-2">
      <div className="aspect-video overflow-hidden rounded-[var(--radius-lg)] bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${active}?rel=0&modestbranding=1`}
          title={videos.find((video) => video.id === active)?.title ?? "BETHEL video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
          className="size-full"
        />
      </div>

      {!compact && videos.length > 1 ? (
        <ul className="grid grid-cols-2 gap-2">
          {videos.map((video) => (
            <li key={video.id}>
              <button
                type="button"
                onClick={() => setActive(video.id)}
                aria-pressed={video.id === active}
                className={`block w-full text-left ${
                  video.id === active ? "opacity-100" : "opacity-80 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`aspect-video w-full rounded-[var(--radius-md)] object-cover ${
                    video.id === active ? "ring-2 ring-royal" : ""
                  }`}
                />
                <span className="mt-1 line-clamp-2 block text-xs leading-snug text-text">
                  {video.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
