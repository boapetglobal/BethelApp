import Link from "next/link";

import { Crest } from "@/components/bethel/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <Crest size={64} />
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-text-2">Page not found</p>
      <h1 className="font-display text-4xl tracking-tight text-text">
        We could not find that page
      </h1>
      <p className="max-w-sm text-sm leading-relaxed text-text-2">
        The link may be old, or the page may not exist yet. The home screen always works.
      </p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-5 text-sm font-medium text-white hover:bg-royal-ink"
      >
        Back to BETHEL
      </Link>
    </main>
  );
}
