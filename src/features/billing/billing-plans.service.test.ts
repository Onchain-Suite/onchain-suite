import { beforeEach, describe, expect, it, vi } from "vitest";

import { billingPlansService } from "./billing-plans.service";
import { BillingQuoteUnavailableError } from "./utils/line-quote";

const request = vi.hoisted(() => vi.fn());
vi.mock("./billing-http", () => ({
  billingRequest: request,
  pickOrgId: vi.fn(),
}));

describe("billingPlansService quotes", () => {
  beforeEach(() => {
    request.mockReset();
  });

  it("rejects on endpoint failure instead of returning a curve price", async () => {
    request.mockImplementation(() => Promise.reject(new Error("503")));
    const quote = await billingPlansService.getLineQuote("suite", 11_000).then(
      () => "resolved",
      (e: Error) => e.message
    );
    const pricing = await billingPlansService.getContactPricing(11_000).then(
      () => "resolved",
      (e: Error) => e.message
    );
    expect([quote, pricing]).toEqual(["503", "503"]);
  });

  it("rejects when the payload has no usable price", async () => {
    request.mockResolvedValue({ monthlyPrice: "n/a" });
    await expect(
      billingPlansService.getLineQuote("send", 5_000)
    ).rejects.toBeInstanceOf(BillingQuoteUnavailableError);
    request.mockResolvedValue({ quote: {}, anchors: [] });
    await expect(
      billingPlansService.getContactPricing(5_000)
    ).rejects.toBeInstanceOf(BillingQuoteUnavailableError);
  });

  it("returns the real quote, including a real 0", async () => {
    request.mockResolvedValue({ data: { monthlyPrice: 0 } });
    const q = await billingPlansService.getLineQuote("suite", 100);
    expect(q.monthlyPrice).toBe(0);
  });
});
