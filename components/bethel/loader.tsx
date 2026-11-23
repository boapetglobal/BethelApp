import { Crest } from "@/components/bethel/logo";
import { cn } from "@/lib/utils";

type Variant = "full" | "section" | "inline";

/**
 * The single loading component for the whole app (§2,501–2,690).
 * Variants exist so a section refresh never takes over the screen, and so a
 * button submit never shows the crest.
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

  if (variant === "full") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex min-h-dvh flex-col items-center justify-center gap-4 bg-bg px-6",
          className,
        )}
      >
        <Crest size={72} priority />
        <LoadingLabel label={label} />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-14",
        className,
      )}
    >
      <Crest size={40} />
      <LoadingLabel label={label} />
    </div>
  );
}

function LoadingLabel({ label }: { label?: string }) {
  return (
    <span className="flex items-center gap-2 text-sm text-text-2">
      <span
        aria-hidden="true"
        className="size-3.5 rounded-full border-2 border-gold border-t-transparent animate-bethel-spin"
      />
      {label ?? "Loading"}
    </span>
  );
}
