import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { listAdminAppointments } from "@/lib/services/appointments";
import { CHURCH_TIMEZONE } from "@/lib/utils";
import { reviewAppointmentAction } from "./actions";

export const metadata: Metadata = { title: "Appointments" };
export const dynamic = "force-dynamic";

const TABS = ["pending", "confirmed", "past", "all"] as const;

function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: CHURCH_TIMEZONE,
  }).format(new Date(value));
}

function localInputValue(value: string | null) {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CHURCH_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

const STATUS_TONE: Record<string, "neutral" | "success" | "warning" | "danger" | "royal"> = {
  pending: "warning",
  confirmed: "success",
  declined: "danger",
  cancelled: "neutral",
  completed: "royal",
};

export default async function AdminAppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  if (!access.permissions.has("appointment:read") && !access.permissions.has("appointment:manage")) {
    return (
      <Notice tone="warning" title="Appointments are not available for this account">
        <p>Pastoral appointments are handled by the pastor and church admin.</p>
      </Notice>
    );
  }

  const params = await searchParams;
  const status = TABS.includes((params.status ?? "pending") as (typeof TABS)[number])
    ? (params.status as (typeof TABS)[number])
    : "pending";

  const items = await listAdminAppointments(status === "all" ? undefined : status);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Appointments</h1>
        <p className="mt-1 text-sm text-text-2">
          Member requests to meet with the pastor. Confirm a time or reply with a note.
        </p>
      </header>

      {params.saved ? (
        <Notice tone="success" title="Appointment updated">
          <p>The member will see the updated status.</p>
        </Notice>
      ) : null}
      {params.error ? (
        <Notice tone="danger" title="Could not update">
          <p>{params.error === "confirm_time" ? "Choose a confirmed time before confirming." : "Please check the details and try again."}</p>
        </Notice>
      ) : null}

      <nav aria-label="Filter appointments" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link
            key={tab}
            href={tab === "pending" ? "/admin/appointments" : `/admin/appointments?status=${tab}`}
            aria-current={status === tab ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm capitalize ${
              status === tab ? "border-royal text-royal-ink" : "border-border-strong text-text-2 hover:text-text"
            }`}
          >
            {tab}
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <EmptyState
          title="No appointment requests"
          description="New booking requests will appear here."
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <li key={item.id} className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-text">{item.requesterName}</p>
                    <Badge tone={STATUS_TONE[item.status] ?? "neutral"}>{item.status}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-text-2">
                    {item.typeName ?? "Appointment"} · Preferred {formatWhen(item.preferredAt)}
                    {item.requesterEmail ? ` · ${item.requesterEmail}` : ""}{item.contactPhone ? ` · ${item.contactPhone}` : ""}
                  </p>
                  {item.memberNote ? <p className="mt-2 text-sm text-text-2">{item.memberNote}</p> : null}
                </div>
              </div>

              <form action={reviewAppointmentAction} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={item.id} />
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-text">Status</span>
                  <select
                    name="status"
                    defaultValue={item.status}
                    className="min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="declined">Declined</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-text">Confirmed time (church time)</span>
                  <input
                    name="confirmedAt"
                    type="datetime-local"
                    defaultValue={localInputValue(item.confirmedAt ?? item.preferredAt)}
                    className="min-h-10 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-medium text-text">Note to member (optional)</span>
                  <textarea
                    name="staffNote"
                    rows={2}
                    maxLength={2000}
                    defaultValue={item.staffNote ?? ""}
                    className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
                  />
                </label>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
                  >
                    Save
                  </button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-text-2">All status changes are recorded in the audit log.</p>
    </div>
  );
}

