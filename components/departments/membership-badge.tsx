import { Badge } from "@/components/ui/badge";

type Status = "pending" | "active" | "suspended" | "declined";

export function MembershipBadge({
  status,
  role,
}: {
  status: Status;
  role?: "member" | "leader";
}) {
  if (status === "active" && role === "leader") return <Badge tone="gold">Leader</Badge>;
  if (status === "active") return <Badge tone="success">Member</Badge>;
  if (status === "pending") return <Badge tone="warning">Pending</Badge>;
  if (status === "suspended") return <Badge tone="danger">Suspended</Badge>;
  return <Badge tone="neutral">Declined</Badge>;
}
