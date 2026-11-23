import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl tracking-tight text-text">Create your account</h1>
        <p className="mt-1.5 text-sm text-text-2">
          An account keeps your journal private to you and syncs your progress across devices.
          You can read public content without one.
        </p>
      </header>

      <RegisterForm />
    </div>
  );
}
