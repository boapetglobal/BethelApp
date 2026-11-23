import type { Metadata } from "next";

import { PhasePlaceholder } from "@/components/bethel/phase-placeholder";

export const metadata: Metadata = { title: "Bible" };

export default function BiblePage() {
  return (
    <PhasePlaceholder
      phase={3}
      title="Bible"
      summary="Read scripture in multiple translations, with notes, highlights and reading plans."
      planned={[
        "Multi-version reader with a Free / Premium version picker",
        "Public-domain translations bundled and available offline",
        "Licensed translations streamed under their licence terms",
        "Verse highlights, private notes, bookmarks and reading history",
        "Search scoped to the active translation",
        "Reading plans with progress",
      ]}
    />
  );
}
