import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff } from "lucide-react";

import { Crest } from "@/components/bethel/logo";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Crest size={72} />
      <div className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-text-2">
        <CloudOff aria-hidden="true" className="size-5" />
      </div>
      <div>
        <h1 className="font-display text-3xl tracking-tight text-text">You are offline</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-text-2">
          That page needs a connection. Anything you have already read today is still
          available from the home screen.
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-5 text-sm font-medium text-white hover:bg-royal-ink"
      >
        Try again
      </Link>
    </main>
  );
}
