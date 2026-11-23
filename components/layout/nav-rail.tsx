"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath } from "@/components/layout/bottom-nav";
import { NAV_ITEMS } from "@/components/layout/nav-items";
import { Wordmark } from "@/components/bethel/logo";
import { cn } from "@/lib/utils";

/**
 * Desktop/tablet navigation. Appears at 1024px and above, where the bottom tab
 * bar is hidden. Same items, same order, same labels — one navigation model.
 */
export function NavRail() {
  const pathname = usePathname();

  return (
    <aside
      data-testid="nav-rail"
      className="fixed inset-y-0 left-0 z-40 hidden w-[var(--shell-rail-w)] flex-col border-r border-border bg-surface px-4 py-6 lg:flex"
    >
      <Link href="/" className="px-2" aria-label="BETHEL home">
        <Wordmark size="md" withMinistry />
      </Link>

      <nav aria-label="Primary" className="mt-8">
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium transition-colors",
                    active
                      ? "bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] text-royal-ink"
                      : "text-text-2 hover:bg-surface-2 hover:text-text",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className="mt-auto px-3 text-[0.65rem] uppercase tracking-[0.18em] text-text-2">
        Our God Answers Prayers
      </p>
    </aside>
  );
}
