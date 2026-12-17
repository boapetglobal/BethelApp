import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => null }));

import { hashOfficeCode } from "@/lib/services/office-verification";

describe("office phone verification code hashing", () => {
  beforeEach(() => {
    process.env.PHONE_OFFICE_CODE_SECRET = "test-secret";
  });

  afterEach(() => {
    delete process.env.PHONE_OFFICE_CODE_SECRET;
  });

  it("produces a deterministic hex HMAC regardless of phone formatting", () => {
    const local = hashOfficeCode("user-1", "07031234567", "123456");
    const intl = hashOfficeCode("user-1", "2347031234567", " 123456 ");

    expect(local).toMatch(/^[0-9a-f]{64}$/);
    expect(local).toBe(intl);
  });

  it("binds the code to the member, phone number and code", () => {
    const base = hashOfficeCode("user-1", "07031234567", "123456");

    expect(hashOfficeCode("user-2", "07031234567", "123456")).not.toBe(base);
    expect(hashOfficeCode("user-1", "07031234568", "123456")).not.toBe(base);
    expect(hashOfficeCode("user-1", "07031234567", "654321")).not.toBe(base);
  });
});
