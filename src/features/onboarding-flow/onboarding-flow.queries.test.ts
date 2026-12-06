import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  onboardingFlowKeys,
  onboardingFlowQueries,
} from "./onboarding-flow.queries";

const svc = vi.hoisted(() => ({
  chains: { listSupported: vi.fn() },
  onboarding: { resolveContract: vi.fn() },
}));
vi.mock("./chains.service", () => ({ chainsService: svc.chains }));
vi.mock("./onboarding.service", () => ({ onboardingService: svc.onboarding }));

type Ctx = { signal: AbortSignal };
const run = (opts: { queryFn?: unknown }): Promise<unknown> =>
  (opts.queryFn as (ctx: Ctx) => Promise<unknown>)({
    signal: new AbortController().signal,
  });

beforeEach(() => vi.resetAllMocks());

describe("onboarding-flow keys", () => {
  it("match the old inline literals", () => {
    expect(onboardingFlowKeys.supportedChains()).toEqual([
      "chains",
      "supported",
    ]);
    expect(
      onboardingFlowKeys.resolveContract("0xabc", "base", ["a", "b"])
    ).toEqual(["onboarding", "resolve-contract", "0xabc", "base", "a,b"]);
    expect(onboardingFlowKeys.resolveContract(null, undefined, [])).toEqual([
      "onboarding",
      "resolve-contract",
      null,
      undefined,
      "",
    ]);
  });

  it("queryOptions carry the factory key", () => {
    expect(onboardingFlowQueries.supportedChains().queryKey).toEqual(
      onboardingFlowKeys.supportedChains()
    );
    const input = { address: "0x1", chain: undefined, preferred: ["a"] };
    expect(onboardingFlowQueries.resolveContract(input).queryKey).toEqual(
      onboardingFlowKeys.resolveContract("0x1", undefined, ["a"])
    );
  });
});

describe("onboarding-flow queryFns", () => {
  it("supportedChains reads the chains service and propagates rejection", async () => {
    svc.chains.listSupported.mockResolvedValueOnce([]);
    await expect(run(onboardingFlowQueries.supportedChains())).resolves.toEqual(
      []
    );
    svc.chains.listSupported.mockRejectedValueOnce(new Error("down"));
    await expect(run(onboardingFlowQueries.supportedChains())).rejects.toThrow(
      "down"
    );
  });

  it("resolveContract sends the chain when picked, else the preferred list", async () => {
    svc.onboarding.resolveContract.mockResolvedValue({ kind: "found" });
    await run(
      onboardingFlowQueries.resolveContract({
        address: "0x1",
        chain: "base",
        preferred: ["eth"],
      })
    );
    expect(svc.onboarding.resolveContract).toHaveBeenLastCalledWith(
      { address: "0x1", chain: "base" },
      { signal: expect.any(AbortSignal) }
    );
    await run(
      onboardingFlowQueries.resolveContract({
        address: "0x1",
        chain: undefined,
        preferred: ["eth"],
      })
    );
    expect(svc.onboarding.resolveContract).toHaveBeenLastCalledWith(
      { address: "0x1", chains: ["eth"] },
      { signal: expect.any(AbortSignal) }
    );
  });

  it("resolveContract propagates rejection", async () => {
    svc.onboarding.resolveContract.mockRejectedValue(new Error("timeout"));
    await expect(
      run(
        onboardingFlowQueries.resolveContract({
          address: "0x1",
          chain: undefined,
          preferred: [],
        })
      )
    ).rejects.toThrow("timeout");
  });

  it("is disabled without an address", () => {
    const off = (address: string | null) =>
      onboardingFlowQueries.resolveContract({
        address,
        chain: undefined,
        preferred: [],
      }).enabled;
    expect(off(null)).toBe(false);
    expect(off("")).toBe(false);
    expect(off("0x1")).toBe(true);
  });
});
