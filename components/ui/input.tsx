import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean;
};

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3.5 py-2.5",
        "text-base text-text placeholder:text-text-2",
        "focus-visible:border-royal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-royal",
        "disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-text-2",
        invalid && "border-danger focus-visible:outline-danger",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}
