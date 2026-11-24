"use client";

import { useState } from "react";

import { getBrowserClient } from "@/lib/supabase/client";
import { updateAvatar } from "@/app/(public)/profile/settings/actions";

/** Uploads to avatars/<uid>/… and saves the public URL on the profile. */
export function AvatarUpload({ initialUrl }: { initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Choose an image.");
    if (file.size > 2 * 1024 * 1024) return setError("Keep it under 2 MB.");

    const supabase = getBrowserClient();
    if (!supabase) return setError("Not configured.");

    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) return setError("Sign in again.");

    setBusy(true);
    try {
      const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
      const path = `${uid}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { cacheControl: "3600", upsert: true });

      if (uploadError) return setError("Upload failed.");

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const result = await updateAvatar(data.publicUrl);
      if (!result.ok) return setError(result.error ?? "Could not save.");
      setUrl(data.publicUrl);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-2">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Your photo" className="size-full object-cover" />
        ) : (
          <span className="text-xs text-text-2">Photo</span>
        )}
      </span>
      <div className="min-w-0">
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
          className="block w-full text-xs text-text-2 file:mr-2 file:rounded-full file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:text-text"
        />
        <p className="mt-1 text-xs text-text-2">
          {busy ? "Uploading…" : error ?? "JPG/PNG, up to 2 MB. Shows on your welcome card."}
        </p>
      </div>
    </div>
  );
}
