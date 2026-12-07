"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { Eye, EyeOff } from "lucide-react";

import { Notice } from "@/components/ui/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";
import {
  register,
  requestPasswordReset,
  signIn,
  updatePassword,
} from "@/app/(auth)/actions";
import type { AuthState } from "@/lib/validation/auth";

const initial: AuthState = { status: "idle" };

function FormError({ state }: { state: AuthState }) {
  if (state.status !== "error" || !state.message) return null;
  return (
    <Notice tone="danger" title="That did not work">
      <p>{state.message}</p>
    </Notice>
  );
}

function FormSuccess({ state }: { state: AuthState }) {
  if (state.status !== "success" || !state.message) return null;
  return (
    <Notice tone="success" title="Check your inbox">
      <p>{state.message}</p>
    </Notice>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, initial);

  return (
    <form action={action} noValidate className="space-y-4">
      <input type="hidden" name="next" value={next} />

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
        />
        <span id="email-error">
          <FieldError>{state.fieldErrors?.email}</FieldError>
        </span>
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-2">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="text-sm font-medium text-royal hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
        />
        <span id="password-error">
          <FieldError>{state.fieldErrors?.password}</FieldError>
        </span>
      </div>

      <FormError state={state} />

      <Button type="submit" fullWidth loading={pending}>
        Sign in
      </Button>

      <p className="text-center text-sm text-text-2">
        New here?{" "}
        <Link href="/register" className="font-medium text-royal hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, initial);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);

  return (
    <form action={action} noValidate className="space-y-4">
      <div>
        <Label htmlFor="displayName">Your name</Label>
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
        <Label htmlFor="email">Email</Label>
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
        <p className="mt-1.5 text-sm text-text-2">Required so the pastor can reach you about appointments.</p>
      </div>

      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={passwordVisible ? "text" : "password"}
            autoComplete="new-password"
            required
            invalid={Boolean(state.fieldErrors?.password)}
            className="pl-8"
          />
          <button
            type="button"
            onClick={() => setPasswordVisible(!passwordVisible)}
            aria-label={passwordVisible ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-2 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal focus-visible:outline-offset-1"
          >
            {passwordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
          <FieldError>{state.fieldErrors?.password}</FieldError>
          <p className="mt-1.5 text-sm text-text-2">At least 10 characters.</p>
        </div>
      </div>

      <div>
        <Label htmlFor="confirmPassword">Confirm password</Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type={confirmPasswordVisible ? "text" : "password"}
            autoComplete="new-password"
            required
            invalid={Boolean(state.fieldErrors?.confirmPassword)}
            className="pl-8"
          />
          <button
            type="button"
            onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
            aria-label={confirmPasswordVisible ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-2 hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal focus-visible:outline-offset-1"
          >
            {confirmPasswordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
          <FieldError>{state.fieldErrors?.confirmPassword}</FieldError>
        </div>
      </div>

      <FormError state={state} />
      <FormSuccess state={state} />

      <Button type="submit" fullWidth loading={pending}>
        Create account
      </Button>

      <p className="text-center text-sm text-text-2">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-royal hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);

  return (
    <form action={action} noValidate className="space-y-4">
      <div>
        <Label htmlFor="email">Email</Label>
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
      </div>

      <FormError state={state} />
      <FormSuccess state={state} />

      <Button type="submit" fullWidth loading={pending}>
        Send reset link
      </Button>

      <p className="text-center text-sm text-text-2">
        <Link href="/login" className="font-medium text-royal hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);

  return (
    <form action={action} noValidate className="space-y-4">
      <div>
        <Label htmlFor="password">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          invalid={Boolean(state.fieldErrors?.password)}
        />
        <FieldError>{state.fieldErrors?.password}</FieldError>
      </div>

      <div>
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          invalid={Boolean(state.fieldErrors?.confirmPassword)}
        />
        <FieldError>{state.fieldErrors?.confirmPassword}</FieldError>
      </div>

      <FormError state={state} />
      <FormSuccess state={state} />

      <Button type="submit" fullWidth loading={pending}>
        Set new password
      </Button>
    </form>
  );
}