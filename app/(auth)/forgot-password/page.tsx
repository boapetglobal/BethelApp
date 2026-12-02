import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Reset your password</h1>
        <p className="mt-1.5 text-sm text-text-2">
          Enter the email you registered with. If an account exists, we will send a single-use
          reset link.
        </p>
      </header>

      <ForgotPasswordForm />
    </div>
  );
}
