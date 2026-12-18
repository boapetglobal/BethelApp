"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

import {
  createUserAction,
  type CreateUserState,
} from "@/app/(admin)/admin/members/actions";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Notice } from "@/components/ui/notice";
import { ROLE_LABELS, STAFF_ROLES } from "@/lib/permissions";

const initial: CreateUserState = { status: "idle" };

function PasswordField({
  id,
  name,
  label,
  error,
  hint,
}: {
  id: string;
  name: string;
  label: string;
  error?: string;
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          invalid={Boolean(error)}
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-text-2 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
        </button>
      </div>
      <FieldError>{error}</FieldError>
      {hint ? <FieldHint>{hint}</FieldHint> : null}
    </div>
  );
}

export function CreateUserForm({ canAssignRoles }: { canAssignRoles: boolean }) {
  const [state, action, pending] = useActionState(createUserAction, initial);

  if (state.status === "success") {
    return (
      <Notice
        tone="success"
        title="Account created"
        action={
          <div className="flex flex-wrap gap-3">
            {state.userId ? (
              <Link
                href={`/admin/members/${state.userId}`}
                className="text-sm font-medium text-royal-ink underline underline-offset-4"
              >
                Open member profile
              </Link>
            ) : null}
            <Link href="/admin/members" className="text-sm text-text-2 underline underline-offset-4">
              Back to members
            </Link>
          </div>
        }
      >
        <p>The account is active and can sign in with the password you set.</p>
      </Notice>
    );
  }

  return (
    <form action={action} noValidate className="max-w-xl space-y-4">
      {state.status === "error" && state.message ? (
        <p role="alert" className="rounded-[var(--radius-md)] border border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_9%,transparent)] p-3 text-sm text-danger-ink">
          {state.message}
        </p>
      ) : null}

      <div>
        <Label htmlFor="displayName">Full name</Label>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          required
          invalid={Boolean(state.fieldErrors?.displayName)}
        />
        <FieldError>{state.fieldErrors?.displayName}</FieldError>
      </div>

      <div>
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          invalid={Boolean(state.fieldErrors?.email)}
        />
        <FieldError>{state.fieldErrors?.email}</FieldError>
        <FieldHint>The email is treated as confirmed, so no verification step is needed.</FieldHint>
      </div>

      <div>
        <Label htmlFor="phone">Phone number</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          invalid={Boolean(state.fieldErrors?.phone)}
        />
        <FieldError>{state.fieldErrors?.phone}</FieldError>
      </div>

      <PasswordField
        id="password"
        name="password"
        label="Password"
        error={state.fieldErrors?.password}
        hint="At least 10 characters. Share it with the person after creating the account."
      />
      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label="Confirm password"
        error={state.fieldErrors?.confirmPassword}
      />

      {canAssignRoles ? (
        <div>
          <Label htmlFor="role">Staff role</Label>
          <select
            id="role"
            name="role"
            defaultValue=""
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3.5 py-2.5 text-base text-text focus-visible:border-royal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-royal"
          >
            <option value="">Member (no staff role)</option>
            {STAFF_ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
          <FieldHint>
            A staff role also opens admin access. You can change or remove it later from the member page.
          </FieldHint>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" loading={pending}>
          Create account
        </Button>
        <Link href="/admin/members" className="text-sm text-text-2 hover:text-text">
          Cancel
        </Link>
      </div>
    </form>
  );
}
