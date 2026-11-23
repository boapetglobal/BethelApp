import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/auth/forms";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Set a new password</h1>
        <p className="mt-1.5 text-sm text-text-2">
          Choose something you have not used before. You will be signed out of other sessions.
        </p>
      </header>

      <Notice tone="warning" title="This link is single-use">
        <p>If it has expired, request a new reset link from the sign-in page.</p>
      </Notice>

      <ResetPasswordForm />
    </div>
  );
}
