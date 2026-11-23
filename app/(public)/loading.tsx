import { BethelLoader } from "@/components/bethel/loader";

/**
 * Section loader, not a full-screen takeover: it renders inside the app shell,
 * so navigation stays available while the page resolves.
 */
export default function PublicLoading() {
  return <BethelLoader variant="section" label="Loading Scripture and today’s word" />;
}
