import Link from "next/link";

import type { BibleVersion } from "@/lib/services/bible";

/** Server-rendered links: shareable, crawlable, no client state. */
export function VersionSwitcher({
  versions,
  currentCode,
  path,
}: {
  versions: BibleVersion[];
  currentCode: string;
  path: string;
}) {
  if (versions.length <= 1) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-[0.14em] text-text-2">
        Translation
      </span>
      {versions.map((version) => (
        <Link
          key={version.code}
          href={`${path}?v=${version.code}`}
          aria-current={version.code === currentCode ? "true" : undefined}
          title={version.name}
          className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs ${
            version.code === currentCode
              ? "border-royal bg-[color-mix(in_srgb,var(--royal)_10%,transparent)] text-royal-ink"
              : "border-border-strong text-text-2 hover:text-text"
          }`}
        >
          {version.abbreviation}
        </Link>
      ))}
    </div>
  );
}
