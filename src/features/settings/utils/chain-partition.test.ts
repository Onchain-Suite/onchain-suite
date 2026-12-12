import { describe, expect, it } from "vitest";

import { partitionChains } from "./chain-partition";
import type { SupportedChain } from "@/settings/types/project-settings";

const chain = (slug: string, testnet: boolean): SupportedChain => ({
  slug,
  label: slug,
  family: "evm",
  testnet,
});

describe("partitionChains", () => {
  it("splits by testnet and keeps the order", () => {
    const groups = partitionChains([
      chain("a", false),
      chain("t1", true),
      chain("b", false),
      chain("t2", true),
    ]);
    expect(groups.mainnet.map((c) => c.slug)).toEqual(["a", "b"]);
    expect(groups.testnet.map((c) => c.slug)).toEqual(["t1", "t2"]);
  });

  it("returns two empty groups for no chains", () => {
    expect(partitionChains([])).toEqual({ mainnet: [], testnet: [] });
  });
});
