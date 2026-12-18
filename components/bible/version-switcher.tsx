import Link from "next/link";

import type { BibleVersion } from "@/lib/services/bible";

/** Server-rendered links: shareable, crawlable, no client state. */
export function VersionSwitcher({
  versions,
  currentCode,
  path,
  extraQuery,
}: {
  versions: BibleVersion[];
  currentCode: string;
  path: string;
  extraQuery?: Record<string, string>;
}) {
  if (versions.length <= 1) return null;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <span className="shrink-0 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-text-2">
        Version
      </span>
      {versions.map((version) => {
        const query = new URLSearchParams({ v: version.code, ...extraQuery });
        return (
          <Link
            key={version.code}
            href={`${path}?${query.toString()}`}
            aria-current={version.code === currentCode ? "true" : undefined}
            title={version.name}
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[0.68rem] leading-5 ${
              version.code === currentCode
                ? "border-royal bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] text-royal-ink"
                : "border-border-strong text-text-2 hover:text-text"
            }`}
          >
            {version.abbreviation}
          </Link>
        );
      })}
    </div>
  );
}
