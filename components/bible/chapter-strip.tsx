"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Horizontal chapter strip (as in the reference video). Sticks under the header,
 * keeps the current chapter centred on load, and never wraps.
 */
export function ChapterStrip({
  bookPath,
  chapterCount,
  current,
  versionCode,
}: {
  bookPath: string;
  chapterCount: number;
  current: number;
  versionCode: string;
}) {
  const active = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);

  return (
    <nav
      aria-label="Chapters"
      className="sticky top-14 z-20 -mx-5 border-b border-border bg-bg/95 px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8"
    >
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href={bookPath}
          aria-label="Back to chapters"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border-strong text-text-2 hover:bg-surface-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
        <Link
          href={bookPath}
          className="inline-flex h-9 shrink-0 items-center rounded-full border border-border-strong px-3 text-xs font-medium text-text-2 hover:bg-surface-2"
        >
          Chapters
        </Link>
        {Array.from({ length: chapterCount }, (_, index) => index + 1).map((number) => {
          const isActive = number === current;
          return (
            <Link
              key={number}
              ref={isActive ? active : undefined}
              href={`${bookPath}/${number}?v=${versionCode}`}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-royal text-sm font-semibold text-white"
                  : "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-sm tabular-nums text-text-2 hover:border-border-strong hover:text-text"
              }
            >
              {number}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
