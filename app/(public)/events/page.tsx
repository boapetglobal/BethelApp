import type { Metadata } from "next";

import { PhasePlaceholder } from "@/components/bethel/phase-placeholder";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage() {
  return (
    <PhasePlaceholder
      phase={6}
      title="Events"
      summary="Programmes, services and special meetings, with reminders that arrive once."
      planned={[
        "Event calendar and detail pages",
        "Registration with capacity and waitlist",
        "Add to calendar",
        "Reminders scheduled in your own time zone",
        "Verified live-service status — never a fake “LIVE” badge",
      ]}
    />
  );
}
