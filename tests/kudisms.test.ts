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

  it("sends channel=voiceotp to /sendotp", async () => {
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
    const body = new URLSearchParams(String(init.body));
    expect(body.get("channel")).toBe("voiceotp");
    expect(body.get("otp_type")).toBe("NUMERIC");
    expect(body.get("otp_length")).toBe("6");
    expect(body.get("recipients")).toBe("2347031234567");
    expect(body.get("token")).toBe("test-token");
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
