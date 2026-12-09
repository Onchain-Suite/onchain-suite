import { describe, expect, it } from "vitest";

import { curlSnippet, keyPlaceholder, smtpRows } from "./snippets";

const base = {
  baseUrl: "https://api.example.com/api/v1/",
  from: "Acme <receipts@acme.xyz>",
  template: {
    id: "cm1",
    alias: "receipt",
    variables: [{ name: "order_id" }, { name: "billing_email" }],
  },
};

describe("snippets", () => {
  it("builds a template send for the mode's key", () => {
    const live = curlSnippet({ ...base, mode: "live" });
    expect(live).toContain("POST https://api.example.com/api/v1/emails");
    expect(live).toContain("Bearer sk_live_…");
    expect(live).toContain('"id": "receipt"');
    expect(live).toContain('"order_id": "<order_id>"');
    expect(live).toContain('"billing_email": "ada@example.com"');
    expect(curlSnippet({ ...base, mode: "test" })).toContain("sk_test_…");
  });

  it("uses the id when there is no alias, and omits empty variables", () => {
    const s = curlSnippet({
      ...base,
      mode: "live",
      template: { id: "cm1", alias: null },
    });
    expect(s).toContain('"id": "cm1"');
    expect(s).not.toContain("variables");
  });

  it("escapes single quotes for the shell", () => {
    const s = curlSnippet({ ...base, mode: "live", from: "O'Neil <a@b.co>" });
    expect(s).toContain("O'\\''Neil");
  });

  it("lists SMTP settings with the key as the password", () => {
    expect(keyPlaceholder("test")).toBe("sk_test_…");
    expect(smtpRows("live").at(-1)?.[1]).toContain("sk_live_…");
  });
});
