import Image from "next/image";
import Link from "next/link";

import { CHURCH } from "@/lib/env";
import { cn } from "@/lib/utils";

/**
 * The crest is the original church logo, unmodified.
 *
 * A text-free mark for app icons does NOT exist yet. Decision D-03 approves
 * producing one, but the artwork is reviewed at the Phase 1 gate. Until then
 * only `crest` and `wordmark` variants are available — there is deliberately
 * no invented emblem anywhere in the codebase.
 */
export function Crest({
  size = 48,
  className,
  priority = false,
}: {
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/aperire-crest.png"
      alt={`${CHURCH.ministry} logo`}
      width={size}
      height={size}
      priority={priority}
      className={cn("object-contain", className)}
    />
  );
}

export function Wordmark({
  size = "md",
  withMinistry = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  withMinistry?: boolean;
  className?: string;
}) {
  const sizes = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-4xl",
  } as const;

  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span
        className={cn(
          "font-display font-semibold tracking-[0.14em] text-text",
          sizes[size],
        )}
      >
        {CHURCH.appName}
      </span>
      {withMinistry ? (
        <span className="mt-1 text-[0.68rem] uppercase tracking-[0.16em] text-text-2">
          {CHURCH.ministryShort}
        </span>
      ) : null}
    </span>
  );
}

export function BrandLockup({
  href = "/",
  size = "md",
  withMinistry = false,
  subtitle,
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
  withMinistry?: boolean;
  subtitle?: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-[var(--radius-sm)]"
      aria-label={`${CHURCH.appName} home`}
    >
      <Crest size={size === "lg" ? 48 : 32} />
      <span className="inline-flex flex-col leading-none">
        <Wordmark size={size} withMinistry={withMinistry} />
        {subtitle ? (
          <span className="mt-1 text-[0.5rem] uppercase tracking-[0.18em] text-text-2">
            {subtitle}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
