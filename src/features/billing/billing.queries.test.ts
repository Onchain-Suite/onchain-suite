import { type FetchQueryOptions, QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppQueryKey } from "@/lib/query/query-keys";

import { billingKeys, billingQueries } from "./billing.queries";

const { service, renewal } = vi.hoisted(() => ({
  service: {
    getOverview: vi.fn(),
    getUsage: vi.fn(),
    getPlan: vi.fn(),
    getPlans: vi.fn(),
    getPlanUsage: vi.fn(),
    getSubscription: vi.fn(),
    getPricedUsage: vi.fn(),
    getBillingInvoices: vi.fn(),
    getCardOnFile: vi.fn(),
    getPaygWallet: vi.fn(),
    getBlockradarUpgradeStatus: vi.fn(),
    getLineQuote: vi.fn(),
  },
  renewal: { getOffer: vi.fn() },
}));
vi.mock("./billing.service", () => ({ billingService: service }));
vi.mock("./renewal.service", () => ({ renewalService: renewal }));

const fetchOne = <TData, TKey extends AppQueryKey>(
  opts: FetchQueryOptions<TData, Error, TData, TKey>
) => new QueryClient().fetchQuery(opts);

beforeEach(() => {
  for (const fn of [...Object.values(service), renewal.getOffer]) {
    fn.mockReset();
    fn.mockResolvedValue({ ok: true });
  }
});

describe("billingKeys: shapes equal the old inline literals", () => {
  it("builds every key exactly", () => {
    expect(billingKeys.all).toEqual(["billing"]);
    expect(billingKeys.overview()).toEqual(["billing", "overview"]);
    expect(billingKeys.usage("month")).toEqual(["billing", "usage", "month"]);
    expect(billingKeys.plan()).toEqual(["billing", "plan"]);
    expect(billingKeys.plans()).toEqual(["billing", "plans"]);
    expect(billingKeys.planUsage("o1")).toEqual([
      "billing",
      "plan-usage",
      "o1",
    ]);
    expect(billingKeys.subscription(null)).toEqual([
      "billing",
      "subscription",
      null,
    ]);
    expect(billingKeys.pricedUsage("o1")).toEqual([
      "billing",
      "priced-usage",
      "o1",
    ]);
    expect(billingKeys.customerInvoices()).toEqual([
      "billing",
      "customer-invoices",
    ]);
    expect(billingKeys.cardOnFile()).toEqual(["billing", "card-on-file"]);
    expect(billingKeys.paygWallet("o1")).toEqual([
      "billing",
      "payg-wallet",
      "o1",
    ]);
    expect(billingKeys.renewal("o1")).toEqual(["billing", "renewal", "o1"]);
    expect(billingKeys.checkoutStatus("ref")).toEqual([
      "billing",
      "checkout-status",
      "ref",
    ]);
    expect(billingKeys.checkoutStatus(undefined)).toEqual([
      "billing",
      "checkout-status",
      undefined,
    ]);
    expect(billingKeys.lineQuote("suite", 5000, 2)).toEqual([
      "billing",
      "line-quote",
      "suite",
      5000,
      2,
    ]);
  });

  it("every key sits under the ['billing'] prefix used by invalidation", () => {
    const keys = [
      billingKeys.overview(),
      billingKeys.usage("month"),
      billingKeys.plan(),
      billingKeys.plans(),
      billingKeys.planUsage("o"),
      billingKeys.subscription("o"),
      billingKeys.pricedUsage("o"),
      billingKeys.customerInvoices(),
      billingKeys.cardOnFile(),
      billingKeys.paygWallet("o"),
      billingKeys.renewal("o"),
      billingKeys.checkoutStatus("r"),
      billingKeys.lineQuote("send", 1, 0),
    ];
    for (const key of keys) expect(key.slice(0, 1)).toEqual(billingKeys.all);
  });
});

describe("billingQueries", () => {
  it("queryOptions keys equal the factory keys", () => {
    expect(billingQueries.usage("month").queryKey).toEqual(
      billingKeys.usage("month")
    );
    expect(billingQueries.planUsage("o1").queryKey).toEqual(
      billingKeys.planUsage("o1")
    );
    expect(billingQueries.lineQuote("send", 3, 1).queryKey).toEqual(
      billingKeys.lineQuote("send", 3, 1)
    );
  });

  it("calls the service with the same arguments as the old call sites", async () => {
    await fetchOne(billingQueries.usage("month"));
    expect(service.getUsage).toHaveBeenCalledWith({ period: "month" });

    await fetchOne(billingQueries.planUsage("o1"));
    expect(service.getPlanUsage).toHaveBeenCalledWith("o1");

    await fetchOne(billingQueries.subscription("o1"));
    expect(service.getSubscription).toHaveBeenCalledWith("o1");

    await fetchOne(billingQueries.pricedUsage("o1"));
    expect(service.getPricedUsage).toHaveBeenCalledWith("o1", { orgId: "o1" });

    await fetchOne(billingQueries.paygWallet("o1"));
    expect(service.getPaygWallet).toHaveBeenCalledWith("o1", { orgId: "o1" });

    await fetchOne(billingQueries.renewal("o1"));
    expect(renewal.getOffer).toHaveBeenCalledOnce();

    await fetchOne(billingQueries.checkoutStatus("ref"));
    expect(service.getBlockradarUpgradeStatus).toHaveBeenCalledWith("ref");

    await fetchOne(billingQueries.checkoutStatus(undefined));
    expect(service.getBlockradarUpgradeStatus).toHaveBeenCalledWith("");
  });

  it("maps the quote line: only 'send' is send, everything else is suite", async () => {
    await fetchOne(billingQueries.lineQuote("send", 2500, 3));
    expect(service.getLineQuote).toHaveBeenLastCalledWith("send", 2500, {
      extraSeats: 3,
    });
    await fetchOne(billingQueries.lineQuote("suite", 100, 0));
    expect(service.getLineQuote).toHaveBeenLastCalledWith("suite", 100, {
      extraSeats: 0,
    });
  });

  it("propagates a service rejection", async () => {
    service.getOverview.mockRejectedValueOnce(new Error("boom"));
    await expect(fetchOne(billingQueries.overview())).rejects.toThrow("boom");
    service.getCardOnFile.mockRejectedValueOnce(new Error("no card"));
    await expect(fetchOne(billingQueries.cardOnFile())).rejects.toThrow(
      "no card"
    );
  });

  it("org-scoped reads are disabled without an org and never fire", async () => {
    for (const opts of [
      billingQueries.planUsage(null),
      billingQueries.subscription(null),
      billingQueries.pricedUsage(null),
      billingQueries.paygWallet(null),
      billingQueries.renewal(null),
    ]) {
      expect(opts.enabled).toBe(false);
    }
    expect(billingQueries.planUsage("o1").enabled).toBe(true);
  });

  it("the payg wallet refuses to fetch with no org (defensive)", async () => {
    await expect(fetchOne(billingQueries.paygWallet(null))).rejects.toThrow(
      "No active organization"
    );
    expect(service.getPaygWallet).not.toHaveBeenCalled();
  });

  it("pay-as-you-go has no quote: line-quote is disabled", () => {
    expect(billingQueries.lineQuote("payg", 1, 0).enabled).toBe(false);
    expect(billingQueries.lineQuote("suite", 1, 0).enabled).toBe(true);
  });
});
