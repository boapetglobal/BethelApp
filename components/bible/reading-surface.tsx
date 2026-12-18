"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Reading controls for the Bible reader: font scale (scoped to this surface so
 * the whole UI does not resize) and copy. Both persist locally.
 */
const STORAGE_KEY = "bethel.reading.scale";
const STEPS = [0.9, 1, 1.15, 1.3];

export function ReadingSurface({
  children,
  copyText,
  canCopy,
  label,
  topContent,
}: {
  children: ReactNode;
  copyText: string;
  canCopy: boolean;
  label?: string;
  topContent?: ReactNode;
}) {
  const [scale, setScale] = useState(1);
  const [copied, setCopied] = useState(false);
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Deferred to the next frame: reading localStorage is a visual preference
    // change, and a synchronous setState in an effect would cascade renders.
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = Number(window.localStorage.getItem(STORAGE_KEY));
        if (STEPS.includes(stored)) setScale(stored);
      } catch {
        /* ignore */
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    surface.current?.style.setProperty("--font-scale", String(scale));
  }, [scale]);

  const change = (direction: -1 | 1) => {
    const index = STEPS.indexOf(scale);
    const next = STEPS[Math.min(Math.max(index + direction, 0), STEPS.length - 1)] ?? 1;
    setScale(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      /* ignore */
    }
  };

  return (
    <>
      <div className="sticky top-[6.75rem] z-10 -mx-5 mb-2 space-y-1.5 bg-bg/95 px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8">
        {topContent ? <div className="min-w-0">{topContent}</div> : null}
        <div className="flex items-center gap-1.5">
          {label ? (
            <span className="mr-auto truncate text-xs font-medium text-text">{label}</span>
          ) : null}
          <div className="flex items-center overflow-hidden rounded-full border border-border-strong">
            <button
              type="button"
              onClick={() => change(-1)}
              aria-label="Decrease text size"
              className="min-h-8 min-w-8 px-1.5 text-xs text-text-2 hover:bg-surface-2"
            >
              A−
            </button>
            <span className="px-1 text-xs tabular-nums text-text-2" aria-hidden="true">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => change(1)}
              aria-label="Increase text size"
              className="min-h-8 min-w-8 px-1.5 text-xs text-text-2 hover:bg-surface-2"
            >
              A+
            </button>
          </div>

          {canCopy ? (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(copyText);
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(false);
                }
              }}
              className="min-h-8 rounded-full border border-border-strong px-2.5 text-[0.65rem] text-text-2 hover:bg-surface-2"
            >
              {copied ? "Copied" : "Copy chapter"}
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={surface}
        className="reading measure-reading mx-auto text-center"
        style={{ ["--font-scale" as string]: String(scale) }}
      >
        {children}
      </div>
    </>
  );
}
