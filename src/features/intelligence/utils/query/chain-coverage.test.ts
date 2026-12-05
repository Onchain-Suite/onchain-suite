import { describe, expect, it } from "vitest";

import { getChainCoverageLabel } from "./chain-coverage";
import { DEFAULT_QUERY_SCOPE } from "@/features/intelligence/constants/query";

describe("getChainCoverageLabel", () => {
  it("names the chain families covered", () => {
    expect(getChainCoverageLabel([])).toBe("Auto / multichain");
    expect(getChainCoverageLabel(["eth-mainnet", "base-mainnet"])).toBe("EVM");
    expect(getChainCoverageLabel(["solana-mainnet"])).toBe("Solana");
    expect(getChainCoverageLabel(["eth-mainnet", "solana-mainnet"])).toBe(
      "EVM + Solana"
    );
  });

  it("the default scope covers EVM and Solana with no protocol", () => {
    expect(getChainCoverageLabel(DEFAULT_QUERY_SCOPE.chains)).toBe(
      "EVM + Solana"
    );
    expect(DEFAULT_QUERY_SCOPE.protocolName).toBeUndefined();
    expect(DEFAULT_QUERY_SCOPE.primaryChain).toBe("eth-mainnet");
  });
});
