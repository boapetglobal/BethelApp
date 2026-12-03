"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, RotateCcw, Square } from "lucide-react";

import { getBrowserClient } from "@/lib/supabase/client";

const MAX_SECONDS = 180;
const MAX_BYTES = 25 * 1024 * 1024;
const ALLOWED = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "audio/x-m4a",
  "audio/aac",
]);

type Phase = "idle" | "recording" | "uploading" | "ready" | "error";

function formatTime(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function extensionFor(mime: string) {
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4") || mime.includes("m4a")) return "m4a";
  if (mime.includes("mpeg")) return "mp3";
  if (mime.includes("ogg")) return "ogg";
  if (mime.includes("wav")) return "wav";
  return "webm";
}

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
  return candidates.find((type) => MediaRecorder.isTypeSupported?.(type)) ?? "";
}

export function AudioRecorder() {
  const [supported, setSupported] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [mime, setMime] = useState("");
  const [path, setPath] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const startedRef = useRef(0);
  const previewRef = useRef("");
  const uploadedPathRef = useRef("");

  useEffect(() => {
    setSupported(
      typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia),
    );
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function clearTimer() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  async function upload(blob: Blob, baseMime: string, length: number) {
    const supabase = getBrowserClient();
    if (!supabase) {
      setError("Upload is unavailable: Supabase is not configured.");
      setPhase("error");
      return;
    }

    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) {
      setError("Sign in again before uploading the recording.");
      setPhase("error");
      return;
    }

    setPhase("uploading");
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const objectPath = `${uid}/${id}.${extensionFor(baseMime)}`;

    const { error: uploadError } = await supabase.storage
      .from("testimony-audio")
      .upload(objectPath, blob, { contentType: baseMime, cacheControl: "3600", upsert: false });

    if (uploadError) {
      setError("The recording could not be uploaded. Check your connection and try again.");
      setPhase("error");
      return;
    }

    const previous = uploadedPathRef.current;
    uploadedPathRef.current = objectPath;
    setPath(objectPath);
    setDuration(length);
    setMime(baseMime);
    setPhase("ready");

    if (previous && previous !== objectPath) {
      await supabase.storage.from("testimony-audio").remove([previous]);
    }
  }

  async function finalize(mimeType: string) {
    clearTimer();
    stopTracks();

    const chunks = chunksRef.current;
    chunksRef.current = [];
    const baseMime = (mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
    const blob = new Blob(chunks, { type: baseMime });

    if (blob.size === 0) {
      setPhase("error");
      setError("Nothing was recorded. Try again.");
      return;
    }

    const length = Math.min(
      MAX_SECONDS,
      Math.max(1, Math.round((Date.now() - startedRef.current) / 1000)),
    );

    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(blob);
    previewRef.current = url;
    setPreviewUrl(url);
    setSeconds(length);
    await upload(blob, baseMime, length);
  }

  async function start() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Recording is not supported on this browser. Upload an audio file instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        void finalize(recorder.mimeType || mimeType || "audio/webm");
      };

      recorderRef.current = recorder;
      startedRef.current = Date.now();
      recorder.start(1000);
      setSeconds(0);
      setPhase("recording");

      clearTimer();
      timerRef.current = window.setInterval(() => {
        const elapsed = Math.min(
          MAX_SECONDS,
          Math.floor((Date.now() - startedRef.current) / 1000),
        );
        setSeconds(elapsed);
        if (elapsed >= MAX_SECONDS) stop();
      }, 1000);
    } catch {
      setError("Microphone access was blocked. Allow it in the browser, or upload a file.");
      setPhase("idle");
    }
  }

  function stop() {
    clearTimer();
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    else stopTracks();
  }

  async function reset() {
    setError(null);
    setPhase("idle");
    setSeconds(0);
    setDuration(0);
    setMime("");
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = "";
    }
    setPreviewUrl("");

    const previous = uploadedPathRef.current;
    uploadedPathRef.current = "";
    setPath("");
    if (previous) {
      const supabase = getBrowserClient();
      await supabase?.storage.from("testimony-audio").remove([previous]);
    }
  }

  async function uploadFile(file: File) {
    setError(null);
    if (!file.type.startsWith("audio/")) {
      setError("Choose an audio file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Keep the audio file under 25 MB.");
      return;
    }

    const baseMime = (file.type || "audio/webm").split(";")[0] ?? "audio/webm";
    if (!ALLOWED.has(baseMime)) {
      setError("Use a webm, m4a/mp4, mp3, ogg or wav file.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = objectUrl;

    try {
      await new Promise<void>((resolve, reject) => {
        audio.onloadedmetadata = () => resolve();
        audio.onerror = () => reject(new Error("metadata"));
      });
    } catch {
      URL.revokeObjectURL(objectUrl);
      setError("The audio length could not be read. Try another file.");
      return;
    }

    const length = Math.round(audio.duration);
    if (!Number.isFinite(length) || length < 1) {
      URL.revokeObjectURL(objectUrl);
      setError("The audio length could not be read. Try another file.");
      return;
    }
    if (length > MAX_SECONDS) {
      URL.revokeObjectURL(objectUrl);
      setError("Keep the recording under 3 minutes.");
      return;
    }

    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = objectUrl;
    setPreviewUrl(objectUrl);
    setSeconds(length);
    await upload(file, baseMime, length);
  }

  return (
    <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-text">Record a testimony</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-text-2">
            <span className="font-medium text-text">Start by saying your name</span>, then tell the
            church what God has done.
          </p>
          <p className="mt-1 text-[0.65rem] leading-relaxed text-text-2">
            Keep it under 3 minutes. Audio is reviewed like written testimonies and is not public
            until approved.
          </p>
        </div>
        {phase === "recording" ? (
          <span className="shrink-0 rounded-full border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] px-2.5 py-1 text-[0.65rem] font-medium tabular-nums text-danger-ink">
            {formatTime(seconds)} / 3:00
          </span>
        ) : null}
      </div>

      {supported ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {phase === "idle" || phase === "error" ? (
            <button
              type="button"
              onClick={() => void start()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              <Mic aria-hidden="true" className="size-4" />
              Start recording
            </button>
          ) : null}

          {phase === "recording" ? (
            <button
              type="button"
              onClick={stop}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--danger)] px-4 text-sm font-medium text-white hover:opacity-90"
            >
              <Square aria-hidden="true" className="size-3.5" />
              Stop and use
            </button>
          ) : null}

          {phase === "uploading" ? (
            <span className="text-xs text-text-2">Uploading the recording…</span>
          ) : null}

          {phase === "ready" ? (
            <>
              <span className="inline-flex items-center rounded-full border border-[color-mix(in_srgb,var(--success)_35%,transparent)] bg-[color-mix(in_srgb,var(--success)_12%,transparent)] px-2.5 py-1 text-[0.65rem] font-medium text-success-ink">
                Audio ready · {formatTime(duration)}
              </span>
              <button
                type="button"
                onClick={() => void reset()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border-strong px-3 text-[0.65rem] text-text-2 hover:bg-surface-2 hover:text-text"
              >
                <RotateCcw aria-hidden="true" className="size-3" />
                Record again
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-xs text-text-2">
          This browser cannot record audio. Upload a file below instead.
        </p>
      )}

      <details className="mt-2">
        <summary className="cursor-pointer text-[0.65rem] font-medium text-royal">
          Upload an audio file instead
        </summary>
        <input
          type="file"
          accept="audio/*"
          disabled={phase === "uploading" || phase === "recording"}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadFile(file);
            event.target.value = "";
          }}
          className="mt-2 block w-full text-xs text-text-2 file:mr-2 file:rounded-full file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:text-text"
        />
      </details>

      {previewUrl ? (
        <audio controls preload="metadata" src={previewUrl} className="mt-3 w-full" />
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-xs text-danger-ink">
          {error}
        </p>
      ) : null}

      <input type="hidden" name="audioPath" value={path} />
      <input type="hidden" name="audioDuration" value={duration || ""} />
      <input type="hidden" name="audioMimeType" value={mime} />
    </section>
  );
}
