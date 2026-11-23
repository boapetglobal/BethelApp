"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "bethel.install.dismissed";

/**
 * The prompt appears only when the browser says the app is installable.
 * Dismissal is read inside the event handler (not a mount effect), so there is
 * no cascading render and no dependence on the DOM during render.
 */
export function InstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const handler = (nativeEvent: Event) => {
      nativeEvent.preventDefault();

      let dismissed = false;
      try {
        dismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
      } catch {
        dismissed = true;
      }

      if (!dismissed) setEvent(nativeEvent as InstallEvent);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!event) return null;

  const close = () => {
    setEvent(null);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="fixed inset-x-3 bottom-[calc(var(--shell-bottom)+0.25rem)] z-40 mx-auto max-w-md rounded-[var(--radius-lg)] border border-border bg-surface p-3 shadow-[var(--shadow-float)] lg:hidden">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-royal">
          <Download aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text">Install BETHEL</p>
          <p className="mt-0.5 text-xs leading-relaxed text-text-2">
            Add it to your home screen for offline reading and one-tap access.
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Dismiss install prompt"
          className="-m-2 inline-flex size-9 items-center justify-center rounded-full text-text-2 hover:bg-surface-2"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={async () => {
            await event.prompt();
            const choice = await event.userChoice;
            if (choice.outcome === "accepted") close();
          }}
          className="min-h-9 flex-1 rounded-[var(--radius-sm)] bg-royal px-3 text-sm font-medium text-white hover:bg-royal-ink"
        >
          Install
        </button>
        <button
          type="button"
          onClick={close}
          className="min-h-9 flex-1 rounded-[var(--radius-sm)] border border-border-strong px-3 text-sm font-medium text-text hover:bg-surface-2"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
