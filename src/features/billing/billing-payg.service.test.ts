import { beforeEach, describe, expect, it, vi } from "vitest";

import { billingPaygService } from "./billing-payg.service";

const billingRequest = vi.hoisted(() => vi.fn());
vi.mock("./billing-http", () => ({ billingRequest }));

describe("billingPaygService.getPaygWallet", () => {
  beforeEach(() => billingRequest.mockReset());

  it("keeps a real balance, zero included", async () => {
    billingRequest.mockResolvedValueOnce({ balanceUsd: "12.5" });
    expect((await billingPaygService.getPaygWallet("org")).balanceUsd).toBe(
      12.5
    );
    billingRequest.mockResolvedValueOnce({ balanceUsd: 0 });
    expect((await billingPaygService.getPaygWallet("org")).balanceUsd).toBe(0);
  });

  it("reads a missing or unparseable balance as unknown, never $0", async () => {
    for (const balanceUsd of [undefined, null, "", "n/a"]) {
      billingRequest.mockResolvedValueOnce({ balanceUsd });
      const wallet = await billingPaygService.getPaygWallet("org");
      expect(wallet.balanceUsd).toBeNull();
      expect(wallet.ledger).toEqual([]);
    }
  });
});
