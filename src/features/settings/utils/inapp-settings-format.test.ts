import { describe, expect, it } from "vitest";

import {
  buildOriginRequestBody,
  buildTestPushPayload,
  EMPTY_TEST_PUSH_DRAFT,
  maskKey,
  resolveInAppOrgId,
} from "./inapp-settings-format";

describe("maskKey", () => {
  it("masks by length and keeps empty empty", () => {
    expect(maskKey("")).toBe("");
    expect(maskKey("pk_short")).toBe("pk••••••");
    expect(maskKey("pk_live_abcdef123")).toBe("pk_live_••••••••••••••••");
  });
});

describe("resolveInAppOrgId", () => {
  it("prefers nested session ids, then top level, then cookie", () => {
    expect(
      resolveInAppOrgId({ session: { activeOrganizationId: " a " } }, "c")
    ).toBe("a");
    expect(resolveInAppOrgId({ organizationId: "b" }, "c")).toBe("b");
    expect(resolveInAppOrgId(null, " c ")).toBe("c");
    expect(resolveInAppOrgId({ organizationId: "  " }, null)).toBeNull();
  });
});

describe("buildOriginRequestBody", () => {
  it("defaults to https and reduces to the origin", () => {
    expect(buildOriginRequestBody("app.example.com/x", "staging")).toEqual({
      origin: "https://app.example.com",
      environment: "staging",
    });
    expect(
      buildOriginRequestBody("http://localhost:3000/a", "development").origin
    ).toBe("http://localhost:3000");
  });
  it("requires an origin", () => {
    expect(() => buildOriginRequestBody("  ", "production")).toThrow(
      "Origin is required"
    );
  });
});

describe("buildTestPushPayload", () => {
  const base = { ...EMPTY_TEST_PUSH_DRAFT, walletAddress: " 0x1 " };
  it("validates wallet, title and body", () => {
    expect(() => buildTestPushPayload(EMPTY_TEST_PUSH_DRAFT)).toThrow(
      "Wallet address is required"
    );
    expect(() => buildTestPushPayload(base)).toThrow(
      "Title and body are required"
    );
  });
  it("includes CTA fields only when set", () => {
    expect(buildTestPushPayload({ ...base, title: "t", body: "b" })).toEqual({
      walletAddress: "0x1",
      title: "t",
      body: "b",
    });
    expect(
      buildTestPushPayload({
        ...base,
        title: "t",
        body: "b",
        ctaLabel: " View ",
        ctaUrl: "https://x",
      })
    ).toMatchObject({ ctaLabel: "View", ctaUrl: "https://x" });
  });
});
