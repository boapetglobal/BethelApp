import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type Tone = "neutral" | "gold" | "royal" | "success" | "warning" | "danger" | "phase";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-2 text-text-2 border-border",
  gold: "bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] text-gold-ink border-[color-mix(in_srgb,var(--gold)_45%,transparent)]",
  royal: "bg-[color-mix(in_srgb,var(--royal)_12%,transparent)] text-royal-ink border-[color-mix(in_srgb,var(--royal)_35%,transparent)]",
  success:
    "bg-[color-mix(in_srgb,var(--success)_14%,transparent)] text-success-ink border-[color-mix(in_srgb,var(--success)_35%,transparent)]",
  warning:
    "bg-[color-mix(in_srgb,var(--warning)_18%,transparent)] text-warning-ink border-[color-mix(in_srgb,var(--warning)_40%,transparent)]",
  danger:
    "bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] text-danger-ink border-[color-mix(in_srgb,var(--danger)_35%,transparent)]",
  phase: "bg-transparent text-text-2 border-dashed border-border-strong",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
