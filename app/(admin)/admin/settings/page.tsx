import type { Metadata } from "next";

import { Notice } from "@/components/ui/notice";
import { saveChurchProfileAction, saveHomeLayoutAction } from "@/app/(admin)/admin/settings/actions";
import { getAdminAccess } from "@/lib/auth/session";
import {
  HOME_SECTION_KEYS,
  HOME_SECTION_LABELS,
  getChurchProfile,
  getHomeSections,
} from "@/lib/services/settings";
import { CHURCH_TIMEZONE } from "@/lib/utils";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

const SAVED: Record<string, string> = {
  profile: "Church wording updated across the app.",
  layout: "Home layout saved.",
};

const ERRORS: Record<string, string> = {
  denied: "Your role does not allow that.",
  invalid: "Please check the values and try again. The support email must be valid.",
  save: "The change could not be saved.",
  config: "The database connection is not configured.",
};

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("settings:read")) {
    return (
      <Notice tone="warning" title="You do not have access to settings">
        <p>Settings are visible to church administrators and super admins.</p>
      </Notice>
    );
  }

  const [profile, sections, query] = await Promise.all([
    getChurchProfile(),
    getHomeSections(),
    searchParams,
  ]);

  const canWrite = access.permissions.has("settings:write");
  const canLayout = access.permissions.has("home_blocks:write");
  const saved = query.saved ? SAVED[query.saved] : null;
  const error = query.error ? ERRORS[query.error] : null;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Settings</h1>
        <p className="mt-1 text-sm text-text-2">
          Wording and home layout take effect on the next page load.
        </p>
      </header>

      {saved ? (
        <Notice tone="success" title={saved}>
          <p>Nothing else needs to be done.</p>
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="danger" title="That did not go through">
          <p>{error}</p>
        </Notice>
      ) : null}

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
          Church wording
        </h2>
        <p className="mt-1 text-xs text-text-2">
          The identity line appears in the header; the motto appears in the home greeting and footer.
        </p>

        <form action={saveChurchProfileAction} className="mt-3 space-y-3">
          <div>
            <label htmlFor="identity" className="block text-xs text-text-2">
              Identity line
            </label>
            <input
              id="identity"
              name="identity"
              defaultValue={profile.identity}
              disabled={!canWrite}
              required
              minLength={2}
              maxLength={80}
              className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="motto" className="block text-xs text-text-2">
              Motto
            </label>
            <input
              id="motto"
              name="motto"
              defaultValue={profile.motto}
              disabled={!canWrite}
              required
              minLength={2}
              maxLength={120}
              className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text disabled:opacity-60"
            />
          </div>

          <div>
            <label htmlFor="supportEmail" className="block text-xs text-text-2">
              Support email (optional)
            </label>
            <input
              id="supportEmail"
              name="supportEmail"
              type="email"
              defaultValue={profile.supportEmail}
              disabled={!canWrite}
              maxLength={160}
              placeholder="help@example.org"
              className="mt-1 min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-bg px-3 text-sm text-text placeholder:text-text-2 disabled:opacity-60"
            />
            <p className="mt-1 text-[0.65rem] text-text-2">
              Shown on the profile page as a help link. Leave blank to hide it.
            </p>
          </div>

          {canWrite ? (
            <button
              type="submit"
              className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Save wording
            </button>
          ) : (
            <p className="text-xs text-text-2">Your role can read settings but not change them.</p>
          )}
        </form>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">
          Home layout
        </h2>
        <p className="mt-1 text-xs text-text-2">
          Hidden sections disappear from the dashboard for everyone. Content is never deleted.
        </p>

        <form action={saveHomeLayoutAction} className="mt-3 space-y-2">
          <ul className="divide-y divide-border rounded-[var(--radius-md)] border border-border">
            {HOME_SECTION_KEYS.map((key) => (
              <li key={key} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <label htmlFor={`section-${key}`} className="text-sm text-text">
                  {HOME_SECTION_LABELS[key]}
                </label>
                <input
                  id={`section-${key}`}
                  name={key}
                  type="checkbox"
                  defaultChecked={sections[key]}
                  disabled={!canLayout}
                  className="size-4 disabled:opacity-60"
                />
              </li>
            ))}
          </ul>

          {canLayout ? (
            <button
              type="submit"
              className="mt-3 inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Save home layout
            </button>
          ) : (
            <p className="text-xs text-text-2">Your role cannot change the home layout.</p>
          )}
        </form>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-text-2">System</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-text-2">Church timezone</dt>
            <dd className="text-text">{CHURCH_TIMEZONE}</dd>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <dt className="text-text-2">Stored timezone</dt>
            <dd className="text-text">{profile.timezone}</dd>
          </div>
        </dl>
        <p className="mt-2 text-[0.65rem] leading-relaxed text-text-2">
          The runtime timezone is set at deployment with <code>NEXT_PUBLIC_CHURCH_TIMEZONE</code>.
          Changing it here would not move the scheduler, so it is shown read-only.
        </p>
      </section>
    </div>
  );
}
