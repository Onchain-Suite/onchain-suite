import { describe, expect, it } from "vitest";

import {
  isValidOtpCode,
  mcpPrompt,
  otpPreview,
  otpRequest,
  otpSnippet,
} from "./otp";

const REQ = otpRequest({
  from: "Acme <security@acme.xyz>",
  to: "ada@example.com",
  brand: "Acme",
  code: "794884",
  expiresInMinutes: 10,
  purpose: "sign_in",
});

describe("isValidOtpCode", () => {
  it("takes 4-10 letters or digits only", () => {
    expect(isValidOtpCode("1234")).toBe(true);
    expect(isValidOtpCode("AB12cd34EF")).toBe(true);
    expect(isValidOtpCode("123")).toBe(false);
    expect(isValidOtpCode("12345678901")).toBe(false);
    expect(isValidOtpCode("12 34")).toBe(false);
    expect(isValidOtpCode("12-34")).toBe(false);
  });
});

describe("otpPreview", () => {
  it("states the code in the subject and once in the body", () => {
    const p = otpPreview({
      brand: "Acme",
      code: "794884",
      expiresInMinutes: 10,
      purpose: "sign_in",
    });
    expect(p.subject).toBe("Your Acme verification code is 794884");
    // The plain text leads with the code sentence, and the code stands alone
    // on its own line exactly once after it.
    expect(p.text.startsWith(p.subject)).toBe(true);
    const body = p.text.slice(p.subject.length);
    expect(body.split("794884")).toHaveLength(2);
    expect(p.text).toContain("\n794884\n");
    // No other digits in the lead, expiry or footer that could read as a code.
    for (const line of [p.lead, p.footer]) expect(line).not.toMatch(/\d/);
    expect(p.expiry).toBe(
      "It expires in 10 minutes. If you didn't ask for it, you can ignore this email."
    );
  });

  it("falls back for blanks and says '1 minute'", () => {
    const p = otpPreview({
      brand: " ",
      code: "",
      expiresInMinutes: 1,
      purpose: "reset_password",
    });
    expect(p.subject).toBe("Your Acme verification code is 794884");
    expect(p.lead).toContain("reset your password");
    expect(p.expiry).toContain("1 minute.");
  });
});

describe("otpSnippet", () => {
  it("curl posts the request to /emails/otp with a placeholder key", () => {
    const s = otpSnippet("curl", REQ);
    expect(s).toContain("/api/v1/emails/otp");
    expect(s).toContain("$ONCHAINSUITE_API_KEY");
    expect(s).toContain('"expires_in_minutes": 10');
    expect(s).not.toMatch(/sk_live_[A-Za-z0-9]/);
  });

  it("shell-quotes values with quotes in them", () => {
    const s = otpSnippet("cli", { ...REQ, brand: "Ada's shop" });
    expect(s).toContain(`--brand 'Ada'\\''s shop'`);
    expect(s).toContain("--expires-in 10");
    expect(s).toContain("--purpose sign_in");
  });

  it("SDK calls emails.sendOtp with the API's field names", () => {
    const s = otpSnippet("sdk", REQ);
    expect(s).toContain("onchain.emails.sendOtp(");
    expect(s).toContain("expires_in_minutes: 10");
    expect(s).toContain('@onchainsuite/sdk/server"');
  });

  it("MCP config reads the key from env and never embeds a live key", () => {
    const s = otpSnippet("mcp", REQ);
    const cfg = JSON.parse(s) as {
      mcpServers: { onchainsuite: { env: Record<string, string> } };
    };
    expect(cfg.mcpServers.onchainsuite.env.ONCHAINSUITE_API_KEY).toBe(
      "sk_test_..."
    );
    expect(mcpPrompt(REQ)).toContain("send_otp");
    expect(mcpPrompt(REQ)).toContain("sign in");
  });
});
