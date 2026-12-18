import Link from "next/link";

import { getCurrentUser } from "@/lib/auth/session";
import { BrandLockup } from "@/components/bethel/logo";
import { BackButton } from "@/components/layout/back-button";
import { ThemeToggleServer } from "@/components/bethel/theme-toggle-server";
import { getChurchProfile } from "@/lib/services/settings";
import { initials } from "@/lib/utils";

export async function AppHeader() {
  const [user, profile] = await Promise.all([getCurrentUser(), getChurchProfile()]);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="page-x mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <BackButton />
          <div className="min-w-0 overflow-hidden lg:hidden">
            <BrandLockup size="sm" subtitle={profile.identity} />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <ThemeToggleServer />
          {user ? (
            <Link
              href="/profile"
              aria-label={`Signed in as ${user.displayName}. Open profile`}
              className="ml-1 inline-flex size-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white"
            >
              {initials(user.displayName)}
            </Link>
          ) : (
            <Link
              href="/login"
              className="ml-1 inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-border-strong px-3 text-[13px] font-medium text-text transition-colors hover:bg-surface-2 sm:px-3.5 sm:text-sm"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
