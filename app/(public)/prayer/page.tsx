import type { Metadata } from "next";

import { PhasePlaceholder } from "@/components/bethel/phase-placeholder";

export const metadata: Metadata = { title: "Prayer" };

export default function PrayerPage() {
  return (
    <PhasePlaceholder
      phase={4}
      title="Prayer"
      summary="A private prayer journal, and a confidential way to ask the church to pray with you."
      planned={[
        "Private prayer journal with categories and reminders",
        "Answered-prayer records and notes",
        "Church prayer request submission with anonymity options",
        "Prayer team queue restricted to assigned requests",
        "Server-side privacy guarantees — no administrator can read a journal",
      ]}
    />
  );
}
