import { AppHeader } from "@/components/layout/app-header";
import { BottomNav } from "@/components/layout/bottom-nav";
import { InstallPrompt } from "@/components/bethel/install-prompt";
import { MiniPlayerSlot } from "@/components/layout/mini-player-slot";
import { NavRail } from "@/components/layout/nav-rail";

/**
 * The rail is fixed, so the whole shell — header included — must be inset by
 * its width. Doing it on the wrapper (not on <main>) keeps the header aligned
 * with the content and stops the rail covering the header controls.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:pl-[var(--shell-rail-w)]">
      <NavRail />
      <AppHeader />
      <main id="main" className="shell-main page-x mx-auto w-full max-w-5xl pt-5 sm:pt-7">
        {children}
      </main>
      <MiniPlayerSlot />
      <BottomNav />
      <InstallPrompt />
    </div>
  );
}
