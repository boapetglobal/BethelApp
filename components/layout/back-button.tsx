"use client";

import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

/**
 * A single back control for the whole app, rendered by the header and hidden on
 * the dashboard (nothing to go back to). Falls back to home when the page was
 * opened directly, so it never leaves the site.
 */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/") return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push("/");
      }}
      aria-label="Go back"
      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
    </button>
  );
}
