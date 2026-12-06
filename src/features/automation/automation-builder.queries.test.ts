import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  automationBuilderKeys,
  automationBuilderQueries,
} from "./automation-builder.queries";
import { automationListKeys } from "./automation-list.queries";

const svc = vi.hoisted(() => ({ getContractInterface: vi.fn() }));
vi.mock("@/automation/automation.service", () => ({ automationService: svc }));
vi.mock("@/campaigns", () => ({ campaignsService: {} }));

beforeEach(() => vi.resetAllMocks());

describe("contract interface", () => {
  it("key matches the old literal and omits the org", () => {
    expect(automationBuilderKeys.contractInterface("base", "0xabc")).toEqual([
      "contract-interface",
      "base",
      "0xabc",
    ]);
    expect(
      automationBuilderQueries.contractInterface("base", "0xabc", "o1").queryKey
    ).toEqual(automationBuilderKeys.contractInterface("base", "0xabc"));
  });

  it("queryFn passes chain, address and org; propagates rejection", async () => {
    svc.getContractInterface.mockResolvedValueOnce({ ok: true });
    const opts = automationBuilderQueries.contractInterface(
      "base",
      "0xabc",
      "o1"
    );
    const fn = opts.queryFn as () => Promise<unknown>;
    await expect(fn()).resolves.toEqual({ ok: true });
    expect(svc.getContractInterface).toHaveBeenCalledWith(
      "base",
      "0xabc",
      "o1"
    );
    svc.getContractInterface.mockRejectedValueOnce(new Error("x"));
    await expect(fn()).rejects.toThrow("x");
  });
});

describe("automations invalidation prefix", () => {
  it("['automations'] prefixes builder, detail and graph keys", () => {
    const all = automationListKeys.all();
    expect(all).toEqual(["automations"]);
    for (const key of [
      automationBuilderKeys.detail("a1"),
      automationBuilderKeys.graph("a1"),
      automationBuilderKeys.watches("a1"),
      automationBuilderKeys.catalogTypes(),
      automationListKeys.metrics(),
    ]) {
      expect(key[0]).toBe(all[0]);
    }
  });
});
