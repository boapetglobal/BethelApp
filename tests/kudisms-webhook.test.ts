import { describe, expect, it } from "vitest";

import { classifyDeliveryStatus, parseKudiSmsDeliveryEvent } from "@/lib/services/kudisms-webhook";

describe("KudiSMS delivery webhook parser", () => {
  it("extracts voice delivery fields", () => {
    const event = parseKudiSmsDeliveryEvent({
      type: "voice",
      status: "UNDELIVRD",
      api_reference: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      data: {
        code: "100",
        cost: "4.50",
        recipient: "2348035233432",
        network: "mtn",
        description: "Call could not be delivered",
      },
      vendor: "Kudisms",
    });

    expect(event).toMatchObject({
      eventType: "voice",
      status: "UNDELIVRD",
      code: "100",
      apiReference: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      recipient: "2348035233432",
      network: "mtn",
      description: "Call could not be delivered",
    });
    expect(event?.payload.vendor).toBe("Kudisms");
  });

  it("falls back to top-level fields and tolerates missing data", () => {
    const event = parseKudiSmsDeliveryEvent({
      status: "DELIVERED",
      verification_id: "verification-123",
      code: "000",
      description: "Delivered",
    });

    expect(event).toMatchObject({
      eventType: null,
      status: "DELIVERED",
      code: "000",
      verificationId: "verification-123",
      recipient: null,
      description: "Delivered",
    });
  });

  it("rejects non-object payloads", () => {
    expect(parseKudiSmsDeliveryEvent(null)).toBeNull();
    expect(parseKudiSmsDeliveryEvent("hello")).toBeNull();
    expect(parseKudiSmsDeliveryEvent([1, 2])).toBeNull();
  });

  it("classifies delivery statuses", () => {
    expect(classifyDeliveryStatus("DELIVERED")).toBe("delivered");
    expect(classifyDeliveryStatus("delivrd")).toBe("delivered");
    expect(classifyDeliveryStatus("UNDELIVRD")).toBe("undelivered");
    expect(classifyDeliveryStatus("EXPIRED")).toBe("undelivered");
    expect(classifyDeliveryStatus("REJECTD")).toBe("undelivered");
    expect(classifyDeliveryStatus("UNKNOWN")).toBe("pending");
    expect(classifyDeliveryStatus(null)).toBe("pending");
  });
});
