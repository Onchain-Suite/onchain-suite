import { describe, expect, it } from "vitest";

import { CLIP_BYTES, reviewTemplate } from "./review";

const base = {
  subject: "Your receipt for order {{ order_id }}",
  html: '<p>Thanks.</p><a href="https://acme.xyz/orders/1">Order</a>',
  text: "Thanks.",
  variables: [{ name: "order_id", required: true, default: null }],
};
const ctx = { verifiedDomains: ["acme.xyz"] };
const state = (checks: ReturnType<typeof reviewTemplate>, id: string) =>
  checks.find((c) => c.id === id)?.state;

describe("reviewTemplate", () => {
  it("passes a neutral, complete receipt on a verified domain", () => {
    const checks = reviewTemplate(base, ctx);
    expect(checks.every((c) => c.state === "pass")).toBe(true);
  });

  it("flags promotional wording without blocking", () => {
    const checks = reviewTemplate(
      { ...base, text: "Hurry, 20% off with code THANKS" },
      ctx
    );
    expect(state(checks, "neutral")).toBe("warn");
    expect(checks.find((c) => c.id === "neutral")?.detail).toMatch(
      /percentage off/
    );
  });

  it("fails an empty subject and warns on a long one", () => {
    expect(
      state(reviewTemplate({ ...base, subject: " " }, ctx), "subject")
    ).toBe("fail");
    expect(
      state(
        reviewTemplate({ ...base, subject: "x".repeat(90) }, ctx),
        "subject"
      )
    ).toBe("warn");
  });

  it("warns on a missing text part and undeclared tags", () => {
    const checks = reviewTemplate(
      { ...base, text: null, html: "<p>{{ name }}</p>" },
      ctx
    );
    expect(state(checks, "text")).toBe("warn");
    expect(checks.find((c) => c.id === "tags")?.detail).toMatch(
      /\{\{ name \}\}/
    );
  });

  it("checks links, images and size only when there is HTML", () => {
    const html =
      '<a href="http://acme.xyz">a</a><a href="https://evil.example">b</a><img src="x.png">';
    const checks = reviewTemplate({ ...base, html }, ctx);
    expect(state(checks, "links")).toBe("warn");
    expect(state(checks, "images")).toBe("warn");
    const big = reviewTemplate(
      { ...base, html: `<p>${"a".repeat(CLIP_BYTES + 1)}</p>` },
      ctx
    );
    expect(state(big, "size")).toBe("warn");
    const textOnly = reviewTemplate({ ...base, html: null }, ctx);
    expect(textOnly.some((c) => c.id === "links")).toBe(false);
  });

  it("accepts subdomains of the sending domain, and warns with no domain", () => {
    const sub = reviewTemplate(
      { ...base, html: '<a href="https://app.acme.xyz/x">x</a>' },
      ctx
    );
    expect(state(sub, "links")).toBe("pass");
    expect(state(reviewTemplate(base, { verifiedDomains: [] }), "domain")).toBe(
      "warn"
    );
  });
});
