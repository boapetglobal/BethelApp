import { BethelLoader } from "@/components/bethel/loader";

/**
 * Admin navigation uses the same branded mark, but section-level only: a
 * full-screen splash on every route change would obstruct staff doing rapid
 * work (§2,669).
 */
export default function AdminLoading() {
  return <BethelLoader variant="section" label="Loading administration" />;
}
