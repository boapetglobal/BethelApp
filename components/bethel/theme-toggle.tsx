"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { THEME_COOKIE, type ThemeChoice } from "@/components/bethel/theme-script";

const ORDER: ThemeChoice[] = ["system", "light", "dark"];

const LABELS: Record<ThemeChoice, string> = {
  system: "Theme: system",
  light: "Theme: light",
  dark: "Theme: dark",
};

const ICONS = {
  system: Monitor,
  light: Sun,
  dark: Moon,
} as const;

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  root.setAttribute("data-theme", choice);

  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.setAttribute("data-resolved", choice === "system" ? (prefersDark ? "dark" : "light") : choice);

  document.cookie = `${THEME_COOKIE}=${choice}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * `initialTheme` comes from the server (cookie), so the first client render
 * matches the server HTML exactly — no hydration warning and no mount effect
 * reading the DOM.
 */
export function ThemeToggle({ initialTheme = "system" }: { initialTheme?: ThemeChoice }) {
  const [choice, setChoice] = useState<ThemeChoice>(initialTheme);

  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => apply("system");
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [choice]);

  const Icon = ICONS[choice];

  return (
    <button
      type="button"
      onClick={() => {
        const next = ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length] ?? "system";
        setChoice(next);
        apply(next);
      }}
      aria-label={LABELS[choice]}
      title={LABELS[choice]}
      className="inline-flex size-11 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
