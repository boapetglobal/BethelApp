import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getAdminAccess } from "@/lib/auth/session";
import { getPrayerRequest } from "@/lib/services/prayer-admin";
import { formatLongDate } from "@/lib/utils";
import { assignToMeAction, saveNotesAction, updateStatusAction } from "../actions";

export const metadata: Metadata = { title: "Prayer request" };
export const dynamic = "force-dynamic";

const STATUSES = ["submitted", "received", "assigned", "follow_up", "resolved", "archived"];

export default async function AdminPrayerRequestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.status !== "ok") return null;

  const { id } = await params;
  const request = await getPrayerRequest(id);
  if (!request) notFound();

  const query = await searchParams;
  const canUpdate =
    access.permissions.has("prayer_request:update_status") ||
    access.permissions.has("prayer_request:read_all");
  const canAssign =
    access.permissions.has("prayer_request:assign") ||
    access.permissions.has("prayer_request:read_all");

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav aria-label="Breadcrumb" className="text-sm text-text-2">
        <Link href="/admin/prayer-requests" className="font-medium text-royal hover:underline">
          Prayer requests
        </Link>
      </nav>

      {query.saved ? (
        <Notice tone="success" title="Saved">
          <p>The change was recorded and written to the audit log.</p>
        </Notice>
      ) : null}
      {query.error ? (
        <Notice tone="danger" title="That did not work">
          <p>
            {query.error === "denied"
              ? "Your role does not allow that change."
              : "The change could not be saved. Nothing was altered."}
          </p>
        </Notice>
      ) : null}

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={request.status === "resolved" ? "success" : "neutral"}>
            {request.status.replace("_", " ")}
          </Badge>
          {request.isConfidential ? <Badge tone="warning">Confidential</Badge> : null}
          {request.isAnonymous ? <Badge tone="phase">Anonymous</Badge> : null}
          {request.wantsFollowUp ? <Badge tone="royal">Wants follow-up</Badge> : null}
        </div>
        <h1 className="font-display text-2xl tracking-tight text-text">{request.title}</h1>
        <p className="text-sm text-text-2">
          {formatLongDate(request.createdAt)}
          {request.categoryName ? ` · ${request.categoryName}` : ""}
        </p>
      </header>

      <section className="whitespace-pre-line rounded-[var(--radius-lg)] border border-border bg-surface p-5 text-[0.98rem] leading-relaxed text-text">
        {request.body}
      </section>

      {request.wantsFollowUp || !request.isAnonymous ? (
        <section className="rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-text-2">
            Contact
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-text">
            <li>{request.isAnonymous ? "Submitted anonymously" : (request.contactName ?? "No name given")}</li>
            {request.contactEmail ? <li>{request.contactEmail}</li> : null}
            {request.contactPhone ? <li>{request.contactPhone}</li> : null}
            <li className="text-xs text-text-2">
              Consent recorded {request.consentAt ? formatLongDate(request.consentAt) : "—"} ·{" "}
              {request.isAnonymous ? "identity hidden by request" : "identity visible to staff"}
            </li>
          </ul>
        </section>
      ) : null}

      {canUpdate ? (
        <section className="space-y-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-text">Work this request</h2>

          <form action={updateStatusAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="id" value={request.id} />
            <div className="min-w-40 flex-1">
              <label htmlFor="status" className="block text-xs font-medium uppercase tracking-[0.12em] text-text-2">
                Status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={request.status}
                className="mt-1 min-h-11 w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 text-sm text-text"
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="min-h-11 rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
            >
              Update status
            </button>
          </form>

          {canAssign ? (
            <form action={assignToMeAction}>
              <input type="hidden" name="id" value={request.id} />
              <button
                type="submit"
                className="min-h-11 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
              >
                Assign to me
              </button>
            </form>
          ) : null}

          <form action={saveNotesAction} className="space-y-2">
            <input type="hidden" name="id" value={request.id} />
            <label htmlFor="internalNotes" className="block text-xs font-medium uppercase tracking-[0.12em] text-text-2">
              Internal notes (never shown to the member)
            </label>
            <textarea
              id="internalNotes"
              name="internalNotes"
              rows={4}
              defaultValue={request.internalNotes ?? ""}
              className="w-full rounded-[var(--radius-md)] border border-border-strong bg-surface px-3 py-2 text-sm text-text"
            />
            <button
              type="submit"
              className="min-h-11 rounded-[var(--radius-md)] border border-border-strong px-4 text-sm text-text hover:bg-surface-2"
            >
              Save notes
            </button>
          </form>
        </section>
      ) : (
        <Notice tone="info" title="Read-only access">
          <p>Your role can read assigned requests but not change their status.</p>
        </Notice>
      )}

      <p className="text-xs leading-relaxed text-text-2">
        Confidential requests must never be published, quoted from the pulpit, or shared outside
        the prayer team without the submitter&apos;s permission.
      </p>
    </div>
  );
}
