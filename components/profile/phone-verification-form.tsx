"use client";

import { useActionState, useEffect, useState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import {
  confirmPhoneVerificationOtp,
  sendPhoneVerificationOtp,
  type PhoneOtpState,
} from "@/app/(public)/profile/verify-phone/actions";

const initial: PhoneOtpState = { status: "idle" };

export function PhoneVerificationForm({
  phone,
  verified,
  configured,
}: {
  phone: string | null;
  verified: boolean;
  configured: boolean;
}) {
  const [sendState, sendAction, sending] = useActionState(sendPhoneVerificationOtp, initial);
  const [confirmState, confirmAction, confirming] = useActionState(confirmPhoneVerificationOtp, initial);
  const [successDismissed, setSuccessDismissed] = useState(false);

  useEffect(() => {
    if (confirmState.status !== "success") {
      setSuccessDismissed(false);
      return;
    }
    setSuccessDismissed(true);
    const timer = window.setTimeout(() => setSuccessDismissed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmState.status]);

  if (confirmState.status === "success" && !successDismissed) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 backdrop-blur-sm"
      >
        <div
          role="status"
          aria-live="polite"
          className="
            w-full max-w-sm sm:max-w-md lg:max-w-md mx-auto rounded-2xl border border-[color-mix(in_srgb,var(--success)_40%,transparent)] bg-[color-mix(in_srgb,var(--success)_5%,transparent)] shadow-2xl p-6 transform translate-y-4 opacity-0 transition-all duration-500 ease-out sm:translate-y-0 lg:translate-y-0
          "
        >
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-success-ink mb-4">
            <Check aria-hidden="true" className="size-8" />
          </span>
          <p className="mt-3 text-lg font-semibold text-text text-center">{confirmState.message ?? "Phone verified"}</p>
          <p className="mt-1 text-sm text-text-2 text-center">
            Your phone number is now verified.
          </p>
        </div>
      </div>
    );
  }

  if (confirmState.status === "success" && successDismissed) {
    return null;
  }

  if (verified) {
    return (
      <Notice tone="success" title="Phone verified">
        <p>Your phone number ({phone}) has been verified.</p>
      </Notice>
    );
  }

  if (!phone) {
    return (
      <Notice tone="warning" title="No phone number">
        <p>Add your phone number in Account settings first, then come back here to verify it.</p>
      </Notice>
    );
  }

  return (
    <div className="space-y-4">
      {!configured ? (
        <Notice tone="warning" title="Verification not configured">
          <p>Phone verification is not available right now. Please contact the church office.</p>
        </Notice>
      ) : null}

      <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <p className="text-sm text-text-2">
          We will place a voice call to <span className="font-medium text-text">{phone}</span> and read a 6-digit code.
        </p>
        <form action={sendAction} className="mt-3">
          <Button type="submit" loading={sending} disabled={!configured || !phone}>
            {sendState.verificationSent ? "Call me again" : "Call me with a code"}
          </Button>
        </form>
        {sendState.status === "error" && sendState.message ? (
          <p className="mt-2 text-sm text-danger">{sendState.message}</p>
        ) : null}
        {sendState.status === "success" && sendState.message ? (
          <p className="mt-2 text-sm text-success-ink">{sendState.message}</p>
        ) : null}
      </div>

      <form action={confirmAction} className="space-y-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <div>
          <Label htmlFor="otp">Verification code</Label>
          <Input
            id="otp"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            required
            maxLength={8}
          />
        </div>

        {confirmState.status === "error" && confirmState.message ? (
          <Notice tone="danger" title="Could not verify">
            <p>{confirmState.message}</p>
          </Notice>
        ) : null}
        {confirmState.status === "success" && confirmState.message ? (
          <Notice tone="success" title="Verified">
            <p>{confirmState.message}</p>
          </Notice>
        ) : null}

        <Button type="submit" loading={confirming} disabled={!configured}>
          Confirm code
        </Button>
      </form>
    </div>
  );
}