import { describe, expect, it } from "vitest";

import {
  buildChainOptions,
  buildContractCatalog,
  buildEventDefinitionMap,
  buildEventOptions,
  buildSegmentOptions,
  buildSenderOptions,
  buildTagOptions,
  ensureOption,
  normalizeEmailTemplates,
} from "./builder-options";
import { CHAIN_OPTIONS } from "@/automation/constants/builder";

describe("ensureOption", () => {
  const options = [{ value: "a", label: "A" }];
  it("prepends a stored value the catalog lacks", () => {
    expect(ensureOption(options, "b", "B")).toEqual([
      { value: "b", label: "B" },
      ...options,
    ]);
    expect(ensureOption(options, "b")[0].label).toBe("b");
  });
  it("leaves the list alone for a known or empty value", () => {
    expect(ensureOption(options, "a")).toBe(options);
    expect(ensureOption(options, "")).toBe(options);
  });
});

describe("buildChainOptions", () => {
  it("falls back to the static list while the catalog is empty", () => {
    expect(buildChainOptions(undefined)).toBe(CHAIN_OPTIONS);
    expect(buildChainOptions({ chains: [] })).toBe(CHAIN_OPTIONS);
  });

  it("lists mainnets before tagged testnets", () => {
    const out = buildChainOptions({
      chains: [
        { slug: "sepolia", label: "Sepolia", family: "evm", testnet: true },
        { slug: "base", label: "Base", family: "evm" },
      ],
    });
    expect(out).toEqual([
      { value: "all", label: "All chains" },
      { value: "base", label: "Base" },
      { value: "sepolia", label: "Sepolia", hint: "testnet" },
    ]);
  });
});

describe("buildContractCatalog", () => {
  it("prefers the backend's contracts, defaulting chain and name", () => {
    const out = buildContractCatalog(
      [
        { chain: " ", address: "0x1" },
        { chain: "base", address: "  ", label: "x" },
        { chain: "base", address: "0x2", label: " Pool " },
      ],
      undefined,
      []
    );
    expect(out).toEqual([
      { address: "0x1", chain: "Unknown", name: "0x1" },
      { address: "0x2", chain: "base", name: "Pool" },
    ]);
  });

  it("falls back to the supplied list when nothing is saved", () => {
    const fallback = [{ address: "0xf", chain: "base", name: "F" }];
    expect(buildContractCatalog([], undefined, fallback)).toBe(fallback);
  });
});

describe("buildEventOptions", () => {
  it("dedupes by event name and appends app events last", () => {
    const out = buildEventOptions(
      [
        { id: "1", label: "Swap", chainFamily: "evm", eventName: "Swap" },
        { id: "2", label: "Swap again", chainFamily: "evm", eventName: "Swap" },
      ],
      ["Swap", "signup"]
    );
    expect(out).toEqual([
      { value: "Swap", label: "Swap" },
      { value: "signup", label: "signup · app event" },
    ]);
  });

  it("uses the static event list when the catalog is empty", () => {
    expect(buildEventOptions([], []).length).toBeGreaterThan(0);
  });
});

describe("buildEventDefinitionMap", () => {
  it("keeps the first definition per event", () => {
    const first = { id: "1", label: "A", chainFamily: "evm", eventName: "E" };
    const map = buildEventDefinitionMap([
      first,
      { id: "2", label: "B", chainFamily: "evm", eventName: "E" },
    ]);
    expect(map.get("E")).toBe(first);
  });
});

describe("normalizeEmailTemplates", () => {
  it("uses the library fallback when none were fetched or none parse", () => {
    expect(normalizeEmailTemplates([]).length).toBeGreaterThan(0);
    expect(normalizeEmailTemplates([{ nope: 1 }, "x"]).length).toBeGreaterThan(
      0
    );
  });

  it("normalizes fetched rows", () => {
    expect(
      normalizeEmailTemplates([
        { templateId: "t", title: "Hi", html: "<p/>", provider: "p" },
      ])
    ).toEqual([
      {
        id: "t",
        name: "Hi",
        subject: "Hi",
        category: "Template",
        previewText: "",
        body: "<p/>",
        source: "p",
      },
    ]);
  });
});

describe("buildSenderOptions", () => {
  it("lists the org default, verified senders, and a custom override", () => {
    const out = buildSenderOptions(
      [{ email: "a@x.com", isDefault: true }, { email: "b@x.com" }],
      "z@x.com"
    );
    expect(out.map((o) => o.value)).toEqual([
      "",
      "a@x.com",
      "b@x.com",
      "z@x.com",
    ]);
    expect(out[1].hint).toBe("Default");
    expect(out[3].hint).toBe("custom");
  });

  it("does not duplicate a verified override", () => {
    expect(buildSenderOptions([{ email: "a@x.com" }], "a@x.com")).toHaveLength(
      2
    );
  });
});

describe("picker rows", () => {
  it("shows a contact count only when it is a number", () => {
    const out = buildSegmentOptions([
      { id: "1", name: "VIPs", count: 1200 },
      { id: "2", name: "", count: "n/a" },
    ]);
    expect(out[0].hint).toBe("1,200 contacts");
    expect(out[1]).toEqual({ value: "2", label: "2", hint: undefined });
  });

  it("keys tags by name and drops blanks", () => {
    expect(buildTagOptions([{ name: "a" }, { name: "" }, null])).toEqual([
      { value: "a", label: "a" },
    ]);
  });
});
