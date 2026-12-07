"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { updateProfile, type SettingsState } from "@/app/(public)/profile/settings/actions";

const initial: SettingsState = { status: "idle" };

export function SettingsForm({
  initialName,
  initialPhone,
  email,
}: {
  initialName: string;
  initialPhone: string;
  email: string;
}) {
  const [state, action, pending] = useActionState(updateProfile, initial);

  return (
    <form action={action} className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
      <div>
        <Label htmlFor="displayName">Your name</Label>
        <Input id="displayName" name="displayName" defaultValue={initialName} required maxLength={80} />
      </div>

      <div>
        <Label htmlFor="phone">Phone number</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          placeholder="+234..."
          autoComplete="tel"
          required
        />
        <p className="mt-1 text-xs text-text-2">
          Used for pastoral follow-up when you request an appointment. If you change it, you’ll need to verify it again.
        </p>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" defaultValue={email} disabled readOnly />
      </div>

      {state.status === "error" && state.message ? (
        <Notice tone="danger" title="Could not save">
          <p>{state.message}</p>
        </Notice>
      ) : null}
      {state.status === "success" && state.message ? (
        <Notice tone="success" title="Saved">
          <p>{state.message}</p>
          {state.message.toLowerCase().includes("verify") ? (
            <p className="mt-2">
              <Link href="/profile/verify-phone" className="font-medium text-royal hover:underline">
                Verify phone number
              </Link>
            </p>
          ) : null}
        </Notice>
      ) : null}

      <Button type="submit" loading={pending}>
        Save changes
      </Button>
    </form>
  );
}
