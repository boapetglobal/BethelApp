"use client";

import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { saveListeningProgress } from "@/app/(public)/media/actions";

const SPEEDS = [0.75, 1, 1.25, 1.5];

function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  const hours = Math.floor(minutes / 60);
  if (hours > 0) {
    return `${hours}:${String(minutes % 60).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function AudioPlayer({
  sermonId,
  src,
  title,
  initialPosition = 0,
  signedIn,
}: {
  sermonId: string;
  src: string;
  title: string;
  initialPosition?: number;
  signedIn: boolean;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Resume where the listener stopped. Ignore positions that are effectively
  // at the start or the end, which would confuse rather than help.
  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    const handler = () => {
      setDuration(element.duration || 0);
      if (initialPosition > 5 && initialPosition < (element.duration || Infinity) - 10) {
        element.currentTime = initialPosition;
      }
    };
    element.addEventListener("loadedmetadata", handler);
    return () => element.removeEventListener("loadedmetadata", handler);
  }, [initialPosition]);

  useEffect(() => {
    if (!signedIn) return;
    const timer = window.setInterval(() => {
      const element = audio.current;
      if (element && !element.paused) {
        void saveListeningProgress(sermonId, element.currentTime, element.duration);
      }
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [sermonId, signedIn]);

  const toggle = async () => {
    const element = audio.current;
    if (!element) return;
    if (element.paused) {
      try {
        await element.play();
        setPlaying(true);
        setError(null);
      } catch {
        setError("Playback could not start. Check the audio link.");
      }
    } else {
      element.pause();
      setPlaying(false);
    }
  };

  const seekBy = (delta: number) => {
    const element = audio.current;
    if (!element) return;
    element.currentTime = Math.max(0, Math.min(element.duration || 0, element.currentTime + delta));
  };

  const cycleSpeed = () => {
    const element = audio.current;
    if (!element) return;
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1;
    setSpeed(next);
    if (element) element.playbackRate = next;
  };

  return (
    <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onPause={(event) => {
          setPlaying(false);
          if (signedIn) {
            void saveListeningProgress(sermonId, event.currentTarget.currentTime, event.currentTarget.duration);
          }
        }}
        onEnded={() => setPlaying(false)}
        onError={() => setError("This audio could not be loaded.")}
      />

      <p className="text-xs font-medium uppercase tracking-[0.12em] text-text-2">Sermon audio</p>
      <p className="mt-0.5 truncate text-sm font-medium text-text">{title}</p>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-royal text-white hover:bg-royal-ink"
        >
          {playing ? <Pause aria-hidden="true" className="size-5" /> : <Play aria-hidden="true" className="size-5" />}
        </button>

        <button
          type="button"
          onClick={() => seekBy(-15)}
          aria-label="Back 15 seconds"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border-strong text-text-2 hover:bg-surface-2"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => seekBy(15)}
          aria-label="Forward 15 seconds"
          className="inline-flex size-10 items-center justify-center rounded-full border border-border-strong text-text-2 hover:bg-surface-2"
        >
          <RotateCw aria-hidden="true" className="size-4" />
        </button>

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${speed}x`}
          className="ml-auto min-h-9 rounded-full border border-border-strong px-3 text-xs tabular-nums text-text-2 hover:bg-surface-2"
        >
          {speed}×
        </button>
      </div>

      <input
        type="range"
        min={0}
        max={duration || 0}
        step={1}
        value={Math.min(current, duration || 0)}
        aria-label="Seek"
        onChange={(event) => {
          const element = audio.current;
          if (!element) return;
          element.currentTime = Number(event.target.value);
          setCurrent(Number(event.target.value));
        }}
        className="mt-3 w-full accent-[var(--royal)]"
      />

      <div className="flex justify-between text-xs tabular-nums text-text-2">
        <span>{clock(current)}</span>
        <span>{clock(duration)}</span>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger-ink">
          {error}
        </p>
      ) : null}
      {!signedIn ? (
        <p className="mt-2 text-xs text-text-2">Sign in to resume where you stopped.</p>
      ) : null}
    </div>
  );
}
