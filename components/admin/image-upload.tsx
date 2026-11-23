"use client";

import { useState } from "react";

import { getBrowserClient } from "@/lib/supabase/client";

/**
 * Uploads artwork to the public `sermon-art` bucket and puts the resulting
 * public URL into a hidden field, so the server action receives a plain string.
 *
 * Images only, 2 MB cap. Audio is deliberately not uploadable here: sermon
 * audio belongs in R2/Stream, not Supabase Storage.
 */
export function ImageUpload({
  name,
  initialUrl,
  label = "Artwork",
}: {
  name: string;
  initialUrl?: string | null;
  label?: string;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Keep artwork under 2 MB.");
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError("Upload is unavailable: Supabase is not configured.");
      return;
    }

    setBusy(true);
    try {
      const extension = (file.name.split(".").pop() ?? "jpg").toLowerCase();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("sermon-art")
        .upload(path, file, { cacheControl: "31536000", upsert: false });

      if (uploadError) {
        setError("Upload failed. Check your permission to add media.");
        return;
      }

      const { data } = supabase.storage.from("sermon-art").getPublicUrl(path);
      setUrl(data.publicUrl);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-text">
        {label}
      </label>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <input
          id={name}
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
          className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:text-text"
        />
        {busy ? <span className="text-xs text-text-2">Uploading…</span> : null}
      </div>

      <input type="hidden" name={name} value={url} />

      {url ? (
        <p className="mt-1 truncate text-xs text-text-2">Using: {url}</p>
      ) : (
        <p className="mt-1 text-xs text-text-2">Optional. JPG/PNG/WebP, up to 2 MB.</p>
      )}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-danger-ink">
          {error}
        </p>
      ) : null}
    </div>
  );
}
