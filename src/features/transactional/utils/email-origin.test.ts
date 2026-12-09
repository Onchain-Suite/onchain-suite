import { describe, expect, it } from "vitest";

import type { EmailSummary } from "../contracts";
import { emailsToCsv, originLabel, templateLabel } from "./email-origin";

const email = (over: Partial<EmailSummary> = {}): EmailSummary => ({
  id: "em_1",
  environment: "live",
  from: "Acme <a@acme.xyz>",
  subject: "Your receipt",
  created_at: "2026-12-09T10:00:00Z",
  status: "delivered",
  scheduled_at: null,
  recipient_count: 1,
  tags: [],
  template_id: null,
  template_version: null,
  ...over,
});

describe("originLabel", () => {
  it("reads the kind tag, defaulting to the caller's own request", () => {
    expect(originLabel(email())).toBe("API or SMTP");
    expect(originLabel(email({ tags: [{ name: "kind", value: "otp" }] }))).toBe(
      "Login code"
    );
    expect(
      originLabel(email({ tags: [{ name: "kind", value: "template_test" }] }))
    ).toBe("Test from the editor");
    expect(
      originLabel(
        email({
          tags: [
            { name: "kind", value: "chain_trigger" },
            { name: "event", value: "Deposit" },
            { name: "contract", value: "Vault" },
          ],
        })
      )
    ).toBe("Deposit on Vault");
  });
});

describe("templateLabel", () => {
  it("names the template and version", () => {
    const names = new Map([["cm1", "Receipt"]]);
    expect(templateLabel(email(), names)).toBe("");
    expect(
      templateLabel(email({ template_id: "cm1", template_version: 3 }), names)
    ).toBe("Receipt · v3");
    expect(templateLabel(email({ template_id: "cm9" }), names)).toBe("cm9");
  });
});

describe("emailsToCsv", () => {
  it("quotes commas and neutralises formulas", () => {
    const csv = emailsToCsv(
      [email({ subject: "=HYPERLINK(1)", from: 'A, "B"' })],
      new Map()
    );
    const [head, row] = csv.split("\n");
    expect(head.startsWith("id,status,environment")).toBe(true);
    expect(row).toContain("'=HYPERLINK(1)");
    expect(row).toContain('"A, ""B"""');
  });
});
