import { NextResponse, type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";

/** Server-side init. The amount is validated here; the browser cannot mark itself paid. */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const amountNaira = Number(form.get("amount"));
  const purpose = String(form.get("purpose") ?? "offering");
  const email = String(form.get("email") ?? "").trim() || "giving@bethelministry.org";
  const name = String(form.get("name") ?? "").trim() || null;
  const allowedPurposes = ["offering", "tithe", "building", "missions", "welfare"];

  if (!Number.isFinite(amountNaira) || amountNaira < 500 || amountNaira > 5_000_000) {
    return NextResponse.redirect(new URL("/give?error=amount", request.url));
  }

  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return NextResponse.redirect(new URL("/give?error=config", request.url));

  const amountKobo = Math.round(amountNaira * 100);

  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      amount: amountKobo,
      currency: "NGN",
      callback_url: new URL("/give/callback", request.url).toString(),
      metadata: { purpose, donor_name: name },
    }),
  });

  const json = (await response.json().catch(() => null)) as
    | { status?: boolean; data?: { reference?: string; authorization_url?: string } }
    | null;

  if (!response.ok || !json?.status || !json.data?.reference || !json.data.authorization_url) {
    return NextResponse.redirect(new URL("/give?error=provider", request.url));
  }

  const supabase = createAdminClient();
  if (supabase) {
    await supabase.from("donations").insert({
      reference: json.data.reference,
      amount_kobo: amountKobo,
      purpose: allowedPurposes.includes(purpose) ? purpose : "offering",
      donor_name: name,
      donor_email: email,
      status: "pending",
    });
  }

  return NextResponse.redirect(json.data.authorization_url, { status: 303 });
}
