export type KudiSmsDeliveryEvent = {
  eventType: string | null;
  status: string | null;
  code: string | null;
  apiReference: string | null;
  verificationId: string | null;
  recipient: string | null;
  network: string | null;
  description: string | null;
  payload: Record<string, unknown>;
};

function asString(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
  if (typeof value === "number") return String(value);
  return null;
}

export type DeliveryOutcome = "pending" | "delivered" | "undelivered";

/** Maps a KudiSMS delivery status string to the three states the UI cares about. */
export function classifyDeliveryStatus(status: string | null | undefined): DeliveryOutcome {
  const normalized = (status ?? "").trim().toUpperCase();
  if (!normalized) return "pending";
  if (normalized === "DELIVERED" || normalized === "DELIVRD" || normalized === "COMPLETED") {
    return "delivered";
  }
  if (
    normalized === "UNDELIVRD" ||
    normalized === "UNDELIVERED" ||
    normalized === "EXPIRED" ||
    normalized === "REJECTD" ||
    normalized === "FAILED"
  ) {
    return "undelivered";
  }
  return "pending";
}

/**
 * Normalises a KudiSMS delivery webhook (voice or SMS) into the shape stored in
 * `kudisms_delivery_events`. Returns null when the payload is not an object.
 */
export function parseKudiSmsDeliveryEvent(payload: unknown): KudiSmsDeliveryEvent | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;

  const record = payload as Record<string, unknown>;
  const data =
    record.data && typeof record.data === "object" && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : {};

  return {
    eventType: asString(record.type),
    status: asString(record.status),
    code: asString(data.code) ?? asString(record.code),
    apiReference: asString(record.api_reference) ?? asString(data.api_reference),
    verificationId: asString(record.verification_id) ?? asString(data.verification_id),
    recipient: asString(data.recipient) ?? asString(record.recipient),
    network: asString(data.network) ?? asString(record.network),
    description: asString(data.description) ?? asString(record.description) ?? asString(record.msg),
    payload: record,
  };
}
