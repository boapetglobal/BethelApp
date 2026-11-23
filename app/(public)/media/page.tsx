import type { Metadata } from "next";

import { PhasePlaceholder } from "@/components/bethel/phase-placeholder";

export const metadata: Metadata = { title: "Media" };

export default function MediaPage() {
  return (
    <PhasePlaceholder
      phase={5}
      title="Media"
      summary="Sermons, worship and hymns — audio that keeps playing when the screen locks."
      planned={[
        "Sermon library with speaker, series and topic filters",
        "Reusable audio player with resume and playback speed",
        "Hymns with lyrics and church recordings",
        "Downloads for permitted content, with a storage meter",
        "Continue listening from the home screen",
      ]}
    />
  );
}
