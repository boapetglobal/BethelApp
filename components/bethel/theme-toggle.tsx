"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";

import { THEME_COOKIE, type ThemeChoice } from "@/components/bethel/theme-script";

const ICONS = { light: Sun, dark: Moon } as const;

function apply(choice: ThemeChoice) {
  const root = document.documentElement;
  root.setAttribute("data-theme", choice);
  root.setAttribute("data-resolved", choice);
  document.cookie = `${THEME_COOKIE}=${choice}; path=/; max-age=31536000; samesite=lax`;
}

/** Two states only: light and dark. No system mode. */
export function ThemeToggle({ initialTheme = "light" }: { initialTheme?: ThemeChoice }) {
  const [choice, setChoice] = useState<ThemeChoice>(initialTheme);

  const Icon = ICONS[choice];
  const next: ThemeChoice = choice === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        setChoice(next);
        apply(next);
      }}
      aria-label={choice === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={choice === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex size-11 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
