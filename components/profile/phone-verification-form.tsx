"use client";

import { useActionState, useEffect, useState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import {
  checkPhoneCallDelivery,
  confirmPhoneVerificationOtp,
  sendPhoneVerificationOtp,
  type PhoneDeliveryState,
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
  const [deliveryResult, setDeliveryResult] = useState<{
    forState: PhoneOtpState;
    state: PhoneDeliveryState;
  } | null>(null);
  const [dismissedFor, setDismissedFor] = useState<PhoneOtpState | null>(null);

  // Derived so a fresh send immediately shows "pending" without an extra render.
  const activeDelivery: PhoneDeliveryState = sending
    ? { status: "idle" }
    : deliveryResult?.forState === sendState
      ? deliveryResult.state
      : sendState.status === "success" && sendState.verificationSent
        ? { status: "pending" }
        : { status: "idle" };

  // Poll the KudiSMS delivery callback for a short window after each call so a
  // failed call is reported instead of leaving the member waiting by the phone.
  useEffect(() => {
    if (sending || sendState.status !== "success" || !sendState.verificationSent) return;

    let cancelled = false;
    let timer: number | undefined;
    let attempts = 0;

    const check = async () => {
      attempts += 1;
      try {
        const result = await checkPhoneCallDelivery();
        if (cancelled) return;
        if (result.status === "delivered" || result.status === "undelivered") {
          setDeliveryResult({ forState: sendState, state: result });
          return;
        }
      } catch {
        // Ignore transient polling failures and retry.
      }
      if (!cancelled && attempts < 12) {
        timer = window.setTimeout(check, 4000);
      }
    };

    timer = window.setTimeout(check, 6000);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [sendState, sending]);

  const showOverlay = confirmState.status === "success" && dismissedFor !== confirmState;

  useEffect(() => {
    if (confirmState.status !== "success") return;
    const timer = window.setTimeout(() => setDismissedFor(confirmState), 4000);
    return () => window.clearTimeout(timer);
  }, [confirmState]);

  const overlay = showOverlay ? (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 backdrop-blur-sm">
      <div
        role="status"
        aria-live="polite"
        className="animate-bethel-fade-up mx-auto w-full max-w-sm rounded-2xl border border-[color-mix(in_srgb,var(--success)_40%,transparent)] bg-[color-mix(in_srgb,var(--success)_5%,transparent)] p-6 shadow-2xl sm:max-w-md"
      >
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--success)_12%,transparent)] text-success-ink">
          <Check aria-hidden="true" className="size-8" />
        </span>
        <p className="mt-3 text-center text-lg font-semibold text-text">
          {confirmState.message ?? "Phone verified"}
        </p>
        <p className="mt-1 text-center text-sm text-text-2">Your phone number is now verified.</p>
      </div>
    </div>
  ) : null;

  if (verified) {
    return (
      <>
        {overlay}
        <Notice tone="success" title="Phone verified">
          <p>Your phone number ({phone}) has been verified.</p>
        </Notice>
      </>
    );
  }

  if (!phone) {
    return (
      <>
        {overlay}
        <Notice tone="warning" title="No phone number">
          <p>Add your phone number in Account settings first, then come back here to verify it.</p>
        </Notice>
      </>
    );
  }

  return (
    <div className="space-y-4">
      {overlay}

      {!configured ? (
        <Notice tone="warning" title="Voice calls unavailable">
          <p>
            Voice verification calls are not available right now. If the church office gave you a
            code, you can still enter it below.
          </p>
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
        {sendState.status === "success" && sendState.message && activeDelivery.status !== "undelivered" ? (
          <p className="mt-2 text-sm text-success-ink">{sendState.message}</p>
        ) : null}
        {activeDelivery.status === "pending" ? (
          <p className="mt-2 text-sm text-text-2">Checking whether the call connected…</p>
        ) : null}
        {activeDelivery.status === "delivered" ? (
          <p className="mt-2 text-sm text-success-ink">
            Call connected. Enter the 6-digit code you heard.
          </p>
        ) : null}
        {activeDelivery.status === "undelivered" ? (
          <Notice tone="danger" title="Call not delivered" className="mt-3">
            <p>
              The network could not connect the verification call to your phone
              {activeDelivery.detail ? ` (${activeDelivery.detail})` : ""}. Check that your phone is
              switched on and has signal, wait a minute, then try again. If it keeps failing, please
              contact the church office.
            </p>
          </Notice>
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
          <p className="mt-1.5 text-xs leading-relaxed text-text-2">
            Enter the code you heard on the call, or the code issued by the church office.
          </p>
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

        <Button type="submit" loading={confirming}>
          Confirm code
        </Button>
      </form>
    </div>
  );
}
