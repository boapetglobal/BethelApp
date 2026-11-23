import type { LabelHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-sm font-medium text-text", className)}
      {...props}
    />
  );
}

export function FieldError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-1.5 text-sm text-danger-ink">
      {children}
    </p>
  );
}

export function FieldHint({ children }: { children?: string }) {
  if (!children) return null;
  return <p className="mt-1.5 text-sm text-text-2">{children}</p>;
}
