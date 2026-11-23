import { BrandLockup } from "@/components/bethel/logo";
import { ThemeToggleServer } from "@/components/bethel/theme-toggle-server";

import { Notice } from "@/components/ui/notice";
import { isSupabaseConfigured } from "@/lib/env";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();

  return (
    <div className="min-h-dvh bg-bg">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-6">
        <header className="flex items-center justify-between">
          <BrandLockup size="sm" />
          <ThemeToggleServer />
        </header>

        <main id="main" className="flex flex-1 flex-col justify-center gap-5 py-8">
          {!configured ? (
            <Notice tone="setup" title="Accounts are not configured">
              <p>
                Add your Supabase project URL and anon key to{" "}
                <code className="rounded bg-surface-2 px-1.5 py-0.5">.env.local</code>. The
                forms below are real, but they cannot reach a database until then.
              </p>
            </Notice>
          ) : null}
          {children}
        </main>

        <footer className="text-center text-xs text-text-2">
          <p className="uppercase tracking-[0.2em]">Our God Answers Prayers</p>
        </footer>
      </div>
    </div>
  );
}
