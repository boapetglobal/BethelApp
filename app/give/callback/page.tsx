import type { Metadata } from "next";
import Link from "next/link";

import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Thank you" };
export const dynamic = "force-dynamic";

/**
 * Paystack returns here. The reference is verified with the provider before we
 * show thanks or mark the donation successful — a query string is not proof.
 */
export default async function GiveCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const params = await searchParams;
  const reference = params.reference ?? params.trxref ?? null;

  let verified = false;
  let amount: number | null = null;

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (reference && secret) {
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" },
    );
    const json = (await response.json().catch(() => null)) as
      | { status?: boolean; data?: { status?: string; amount?: number; channel?: string } }
      | null;

    verified = Boolean(json?.status && json.data?.status === "success");
    amount = typeof json?.data?.amount === "number" ? json.data.amount : null;

    const supabase = createAdminClient();
    if (supabase && verified) {
      await supabase
        .from("donations")
        .update({
          status: "success",
          paid_at: new Date().toISOString(),
          channel: json?.data?.channel ?? null,
          provider_payload: json ?? null,
        })
        .eq("reference", reference);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 py-10 text-center">
      <h1 className="font-display text-2xl tracking-tight text-text">
        {verified ? "Thank you" : "We could not confirm that payment"}
      </h1>

      {verified ? (
        <>
          <p className="text-sm leading-relaxed text-text-2">
            Your gift{amount ? ` of ₦${(amount / 100).toLocaleString("en-NG")}` : ""} has been
            received. It keeps the devotional, Bible, sermons and courses free for everyone.
          </p>
          {reference ? (
            <p className="text-xs text-text-2">Reference: {reference}</p>
          ) : null}
        </>
      ) : (
        <p className="text-sm leading-relaxed text-text-2">
          If you completed the payment, it may still be settling. Please keep your receipt and
          contact the church office with the reference if it does not appear.
        </p>
      )}

      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-royal px-4 text-sm font-medium text-white hover:bg-royal-ink"
      >
        Back to BETHEL
      </Link>
    </div>
  );
}
