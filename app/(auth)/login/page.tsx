import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/forms";
import { Notice } from "@/components/ui/notice";
import { safeNextPath } from "@/lib/utils";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Welcome back</h1>
        <p className="mt-1.5 text-sm text-text-2">
          Sign in to continue your reading, prayer journal and saved verses.
        </p>
      </header>

      {params.reset === "1" ? (
        <Notice tone="success" title="Password updated">
          <p>Sign in with your new password.</p>
        </Notice>
      ) : null}

      <LoginForm next={next} />
    </div>
  );
}
