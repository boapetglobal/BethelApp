import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";

import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyPage() {
  return (
    <div className="space-y-6">
      <div className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-royal">
        <MailCheck aria-hidden="true" className="size-5" />
      </div>

      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Check your email</h1>
        <p className="mt-1.5 text-sm text-text-2">
          We sent you a verification link. Open it on this device to finish setting up your
          account.
        </p>
      </header>

      <Notice tone="info" title="Nothing arrived?">
        <p>
          Check the spam folder, and confirm the address you typed. Verification links expire
          after a short time; if yours has expired, sign in and request another.
        </p>
      </Notice>

      <p className="text-center text-sm text-text-2">
        <Link href="/login" className="font-medium text-royal hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
