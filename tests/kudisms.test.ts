import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { sendVoiceOtp } from "@/lib/services/kudisms";

describe("KudiSMS voice OTP", () => {
  beforeEach(() => {
    process.env.KUDISMS_API_TOKEN = "test-token";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.KUDISMS_API_TOKEN;
  });

  it("sends a JSON body with channel=voiceotp to /sendotp", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          status: "success",
          error_code: "000",
          verification_id: "verification-123",
          msg: "Message Sent Successfully",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendVoiceOtp("07031234567");

    expect(result).toEqual({
      ok: true,
      verificationId: "verification-123",
      message: "We are calling your phone now. Listen for the 6-digit code.",
    });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://my.kudisms.net/api/sendotp");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(typeof init.body).toBe("string");
    const body = JSON.parse(String(init.body)) as Record<string, string>;
    expect(body.channel).toBe("voiceotp");
    expect(body.otp_type).toBe("NUMERIC");
    expect(body.otp_length).toBe("6");
    expect(body.recipients).toBe("2347031234567");
    expect(body.token).toBe("test-token");
  });

  it("verifies OTPs with a JSON body", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({ status: "success", error_code: "000", msg: "OTP Verified Successfully." }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const { verifyVoiceOtp } = await import("@/lib/services/kudisms");
    const result = await verifyVoiceOtp("verification-123", " 123456 ");

    expect(result).toEqual({ ok: true, message: "Your phone number has been verified." });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://my.kudisms.net/api/verifyotp");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual({
      token: "test-token",
      verification_id: "verification-123",
      otp: "123456",
    });
  });

  it("surfaces the API error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return new Response(
          JSON.stringify({ status: "error", error_code: "109", msg: "Insufficient balance" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }),
    );

    const result = await sendVoiceOtp("07031234567");

    expect(result).toEqual({ ok: false, message: "Insufficient balance" });
  });
});
