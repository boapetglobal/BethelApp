import { NextResponse, type NextRequest } from "next/server";

import { parseKudiSmsDeliveryEvent } from "@/lib/services/kudisms-webhook";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Receives final voice/SMS delivery status callbacks from KudiSMS. The URL is
 * registered with POST /callback on the KudiSMS account. We always answer 200
 * after parsing so KudiSMS does not keep retrying, and store the raw payload
 * for support diagnostics.
 */
export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const event = parseKudiSmsDeliveryEvent(payload);
  if (!event) {
    return NextResponse.json({ ok: false, error: "Invalid payload." }, { status: 400 });
  }

  console.log("[kudisms-webhook]", JSON.stringify(event.payload));

  const supabase = createAdminClient();
  if (supabase) {
    const { error } = await supabase.from("kudisms_delivery_events").insert({
      event_type: event.eventType,
      status: event.status,
      code: event.code,
      api_reference: event.apiReference,
      verification_id: event.verificationId,
      recipient: event.recipient,
      network: event.network,
      description: event.description,
      payload: event.payload,
    });
    if (error) {
      console.error("[kudisms-webhook] failed to store event", error.message);
    }
  }

  return NextResponse.json({ ok: true });
}

export function GET() {
  return NextResponse.json({ ok: true });
}
