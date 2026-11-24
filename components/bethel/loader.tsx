import { Crest } from "@/components/bethel/logo";
import { CHURCH } from "@/lib/env";
import { cn } from "@/lib/utils";

type Variant = "full" | "section" | "inline";

/**
 * The single branded loading component (§2,501–2,690).
 *
 * - `full`    — cold start / auth resolution. Logo with a gold arc.
 * - `section` — page or list loading. Same logo, smaller; never blocks nav.
 * - `inline`  — buttons, search, submit. Spinner only: the full logo would be
 *               absurd inside a 40px button.
 *
 * All motion is CSS and dies under `prefers-reduced-motion` (global rule), so
 * assistive and low-power devices get a static mark.
 */
export function BethelLoader({
  variant = "section",
  label,
  className,
}: {
  variant?: Variant;
  label?: string;
  className?: string;
}) {
  if (variant === "inline") {
    return (
      <span
        role="status"
        aria-live="polite"
        className={cn("inline-flex items-center gap-2 text-sm text-text-2", className)}
      >
        <span
          aria-hidden="true"
          className="size-4 rounded-full border-2 border-gold border-t-transparent animate-bethel-spin"
        />
        <span>{label ?? "Loading"}</span>
      </span>
    );
  }

  const size = variant === "full" ? 168 : 132;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-5",
        variant === "full" ? "min-h-dvh bg-bg px-6" : "min-h-[65dvh] py-16",
        className,
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        {/* Gold arc tracks around the crest rather than a generic spinner. */}
        <span
          aria-hidden="true"
          className="absolute -inset-4 rounded-full border-[3px] border-[color-mix(in_srgb,var(--gold)_22%,transparent)] border-t-gold animate-bethel-spin"
        />
        <span className="animate-bethel-breathe inline-flex items-center justify-center rounded-full bg-white p-2 shadow-[0_6px_20px_rgba(7,26,53,0.18)]">
          <Crest size={size} priority={variant === "full"} />
        </span>
      </span>
      <span className="text-center">
        <span className="block text-[0.85rem] uppercase tracking-[0.22em] text-gold">
          {CHURCH.identity}
        </span>
        <span className="mt-2 block text-base text-text-2">{CHURCH.motto}</span>
      </span>
    </div>
  );
}
