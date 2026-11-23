"use client";

import { useEffect, useState } from "react";

import { CHURCH } from "@/lib/env";

const SESSION_KEY = "bethel.splash.seen";

/**
 * Branded splash (§2,501+). Played once per browser session, never on /admin,
 * never on ordinary navigation. It is a visual overlay only: the real page is
 * already rendered underneath, so nothing is blocked and LCP is not delayed.
 */
export function BethelSplash() {
  const [state, setState] = useState<"hidden" | "visible" | "leaving">("hidden");

  useEffect(() => {
    if (window.location.pathname.startsWith("/admin")) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      // Private mode: show it, but never crash on storage access.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hideAt = reduced ? 900 : 1600;
    const endAt = reduced ? 1050 : 1900;

    // Deferred to the next frame rather than set synchronously in the effect:
    // the splash is a visual state change, and deferring avoids a cascading
    // render during the same commit.
    const frame = window.requestAnimationFrame(() => setState("visible"));

    const hideTimer = window.setTimeout(() => setState("leaving"), hideAt);
    const endTimer = window.setTimeout(() => {
      setState("hidden");
      try {
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* ignore */
      }
    }, endAt);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer);
      window.clearTimeout(endTimer);
    };
  }, []);

  if (state === "hidden") return null;

  return (
    <div
      aria-hidden="true"
      className={[
        "fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-navy px-6 text-center",
        "transition-opacity duration-300 ease-out",
        state === "leaving" ? "pointer-events-none opacity-0" : "opacity-100",
      ].join(" ")}
    >
      <div className="relative">
        {/* The icon is the crest on navy with its white plate, so its square
            corners read as part of this navy field. Using it here keeps the
            splash and the home-screen icon visually identical. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/splash-logo.jpg"
          alt=""
          width={200}
          height={200}
          className="animate-bethel-logo-in"
        />
      </div>

      <p className="animate-bethel-fade-up mt-8 font-display text-4xl font-semibold tracking-[0.24em] text-white">
        {CHURCH.appName}
      </p>
      <p className="animate-bethel-fade-up mt-3 max-w-xs text-sm tracking-wide text-white/80">
        {CHURCH.ministry}
      </p>
      <p className="animate-bethel-fade-up mt-6 text-[0.7rem] uppercase tracking-[0.28em] text-gold">
        {CHURCH.identity}
      </p>
      <p className="animate-bethel-fade-up mt-2 text-[0.7rem] uppercase tracking-[0.28em] text-white/70">
        {CHURCH.motto}
      </p>
    </div>
  );
}
