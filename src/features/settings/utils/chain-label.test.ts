import { describe, expect, it } from "vitest";

import { chainLabelLookup } from "./chain-label";

const label = chainLabelLookup([
  { slug: "eth-mainnet", label: "Ethereum" },
  { slug: "base-mainnet", label: "Base" },
]);

describe("chainLabelLookup", () => {
  it("maps a known slug to its label", () => {
    expect(label("eth-mainnet")).toBe("Ethereum");
  });

  it("returns an unknown slug unchanged", () => {
    expect(label("zk-sync")).toBe("zk-sync");
  });

  it("returns an empty string for a missing or empty slug", () => {
    expect(label()).toBe("");
    expect(label("")).toBe("");
  });

  it("reads every slug as itself when no chains loaded", () => {
    expect(chainLabelLookup([])("eth-mainnet")).toBe("eth-mainnet");
  });
});
