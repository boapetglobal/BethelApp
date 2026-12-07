import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/auth/session";
import { listAppointmentTypes, listMyAppointments } from "@/lib/services/appointments";
import { CHURCH_TIMEZONE } from "@/lib/utils";
import { bookAppointmentAction, cancelMyAppointmentAction } from "./actions";

export const metadata: Metadata = { title: "Book an appointment" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  type: "Please choose an appointment type.",
  time: "Choose a preferred date and time.",
  past: "Choose a time from now onward.",
  save: "The request could not be saved. Please try again.",
  invalid: "That request could not be found.",
  config: "The service is not configured yet.",
};

const STATUS: Record<string, { label: string; tone: "neutral" | "success" | "warning" | "danger" | "royal" }> = {
  pending: { label: "Pending", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  declined: { label: "Declined", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  completed: { label: "Completed", tone: "royal" },
};

function formatWhen(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: CHURCH_TIMEZONE,
  }).format(new Date(value));
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; saved?: string; resume?: string }>;
}) {
  const [user, types, query] = await Promise.all([
    getCurrentUser(),
    listAppointmentTypes(),
    searchParams,
  ]);
  const mine = user ? await listMyAppointments(user.id) : [];
  const error = query.error ? ERRORS[query.error] : null;
  const saved = query.saved;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-display text-2xl tracking-tight text-text">Book an appointment</h1>
        <p className="text-sm text-text-2">
          Request a time with the pastor. You will see the confirmed time here once it is reviewed.
        </p>
      </header>

      {saved === "requested" ? (
        <Notice tone="success" title="Request sent">
          <p>Your appointment request was received. The pastor will confirm the time.</p>
        </Notice>
      ) : null}
      {saved === "cancelled" ? (
        <Notice tone="success" title="Request cancelled">
          <p>Your pending appointment request was cancelled.</p>
        </Notice>
      ) : null}
      {error ? (
        <Notice tone="danger" title="Could not submit">
          <p>{error}</p>
        </Notice>
      ) : null}

      <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-text">Request a time</h2>
        <p className="mt-1 text-xs text-text-2">Times are in church time ({CHURCH_TIMEZONE}).</p>

        {!user ? (
          <div className="mt-3 rounded-[var(--radius-md)] border border-border bg-surface-2 p-3 text-sm text-text-2">
            <p>You can view the form, but you need an account to submit a request.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/signup?next=%2Fappointments"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Create account
              </Link>
              <Link
                href="/login?next=%2Fappointments"
                className="inline-flex min-h-10 items-center rounded-[var(--radius-md)] border border-border-strong px-4 text-sm font-medium text-text hover:bg-surface"
              >
                Sign in
              </Link>
            </div>
          </div>
        ) : null}

        <form action={bookAppointmentAction} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="typeId">Appointment type</Label>
            <select
              id="typeId"
              name="typeId"
              required
              defaultValue=""
              className="min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
            >
              <option value="" disabled>
                Choose a type
              </option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} ({type.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="preferredAt">Preferred date &amp; time</Label>
            <Input id="preferredAt" name="preferredAt" type="datetime-local" required />
          </div>

          <div>
            <Label htmlFor="contactPhone">Phone number (optional)</Label>
            <Input id="contactPhone" name="contactPhone" type="tel" maxLength={40} placeholder="So the pastor can reach you" />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="memberNote">Note (optional)</Label>
            <textarea
              id="memberNote"
              name="memberNote"
              rows={4}
              maxLength={2000}
              placeholder="Briefly share what you would like to discuss."
              className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            {user ? (
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Send request
              </button>
            ) : (
              <Link
                href="/signup?next=%2Fappointments"
                className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
              >
                Sign up to send request
              </Link>
            )}
            <p className="text-xs text-text-2">Requests are private to you and the pastor.</p>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-text">My appointments</h2>
        {!user ? (
          <EmptyState
            icon={<CalendarClock aria-hidden="true" className="size-5" />}
            title="Sign in to see your appointments"
            description="Your requests and confirmed times will appear here."
          />
        ) : mine.length === 0 ? (
          <EmptyState
            icon={<CalendarClock aria-hidden="true" className="size-5" />}
            title="No appointment requests yet"
            description="When you book, your request and its status will appear here."
          />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface">
            {mine.map((item) => {
              const meta = STATUS[item.status] ?? { label: "Pending", tone: "warning" as const };
              return (
                <li key={item.id} className="flex flex-wrap items-start gap-3 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-text">{item.typeName ?? "Appointment"}</p>
                    <p className="mt-0.5 text-xs text-text-2">
                      Preferred: {formatWhen(item.preferredAt)}
                    </p>
                    {item.confirmedAt ? (
                      <p className="mt-0.5 text-xs font-medium text-success-ink">
                        Confirmed: {formatWhen(item.confirmedAt)}
                      </p>
                    ) : null}
                    {item.staffNote ? (
                      <p className="mt-1 text-xs text-text-2">Note from pastor: {item.staffNote}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {item.status === "pending" ? (
                      <form action={cancelMyAppointmentAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="min-h-8 rounded-full border border-border-strong px-3 text-xs text-text-2 hover:bg-surface-2"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}


