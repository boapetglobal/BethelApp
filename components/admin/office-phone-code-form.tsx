"use client";

import { useActionState } from "react";

import {
  issueOfficePhoneCodeAction,
  type OfficeCodeState,
} from "@/app/(admin)/admin/members/actions";
import { Button } from "@/components/ui/button";

const initial: OfficeCodeState = { status: "idle" };

export function OfficePhoneCodeForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(issueOfficePhoneCodeAction, initial);

  return (
    <div className="mt-3 space-y-3">
      <form action={action}>
        <input type="hidden" name="userId" value={userId} />
        <Button type="submit" variant="secondary" size="sm" loading={pending}>
          Generate office code
        </Button>
      </form>

      {state.status === "success" && state.code ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[var(--radius-md)] border border-border-strong bg-surface-2 p-3"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-2">
            Office verification code
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.28em] text-text">
            {state.code}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-text-2">
            Valid for 15 minutes and single use. Confirm the member&apos;s identity in person, then
            ask them to enter this code under{" "}
            <span className="font-medium text-text">Profile → Verify phone</span>. Generating a new
            code cancels any earlier code.
          </p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <p className="text-sm text-danger" role="alert">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
