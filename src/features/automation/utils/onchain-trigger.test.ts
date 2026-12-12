import { describe, expect, it } from "vitest";

import {
  buildDiscoveredPatch,
  buildEventPatch,
  buildPastedAddressPatch,
  buildSuggestionPatch,
  buildThresholdChange,
  contractHintKind,
  discoveredCopy,
  eventPlaceholder,
  eventSelectValue,
  readContractAddress,
  readContractValue,
  readResolvedChain,
  readStoredBase,
  resolveAmountText,
  shouldOfferInterface,
  suggestionKey,
  toEventKeyMap,
  toEventOptions,
} from "./onchain-trigger";
import type { PresetEventMatch } from "@/automation/contracts";

const match = (status: PresetEventMatch["status"]): PresetEventMatch => ({
  triggerType: "t",
  status,
  expects: [],
  resolvedEvent: { name: "Transfer" },
  options: [],
  message: "m",
});

describe("contract and chain readers", () => {
  it("trims the address, prefers contractAddress and falls back to contract", () => {
    expect(
      readContractAddress({ contractAddress: " 0xa ", contract: "0xb" })
    ).toBe("0xa");
    expect(readContractAddress({ contract: " 0xb " })).toBe("0xb");
    expect(readContractAddress({})).toBe("");
    expect(readContractAddress({ contractAddress: 5 })).toBe("");
  });

  it("keeps the typed value untrimmed for the input", () => {
    expect(readContractValue({ contractAddress: " 0xa " })).toBe(" 0xa ");
    expect(readContractValue({ contract: "0xb" })).toBe("0xb");
  });

  it("defaults the chain and ignores blank or non-string chains", () => {
    expect(readResolvedChain({})).toBe("eth-mainnet");
    expect(readResolvedChain({ chain: "  " })).toBe("eth-mainnet");
    expect(readResolvedChain({ chain: 3 })).toBe("eth-mainnet");
    expect(readResolvedChain({ chain: " base-mainnet " })).toBe("base-mainnet");
  });
});

describe("readStoredBase", () => {
  it("reads the gte filter on value", () => {
    expect(
      readStoredBase({
        filters: [{ path: "value", operator: "gte", value: "10" }],
      })
    ).toBe("10");
  });
  it("is empty for malformed or missing filters", () => {
    expect(readStoredBase({})).toBe("");
    expect(readStoredBase({ filters: "x" })).toBe("");
    expect(
      readStoredBase({ filters: [null, { path: "value", operator: "exists" }] })
    ).toBe("");
    expect(
      readStoredBase({
        filters: [{ path: "value", operator: "gte", value: 10 }],
      })
    ).toBe("");
  });
});

describe("amount draft", () => {
  const draft = { text: "1.", base: "", from: "" };
  it("shows the draft while it matches the stored value", () => {
    expect(resolveAmountText(draft, "", 18)).toBe("1.");
    expect(resolveAmountText({ ...draft, base: "5", from: "9" }, "5", 18)).toBe(
      "1."
    );
  });
  it("falls back to the stored amount, or empty for invalid decimals", () => {
    expect(resolveAmountText(draft, "1000000", 6)).toBe("1");
    expect(resolveAmountText(null, "1000000", null)).toBe("");
  });
  it("commits gte for a usable amount and keeps a real 0 as 0", () => {
    const c = buildThresholdChange("2", 6, "");
    expect(c.patch).toEqual({
      amountDecimals: 6,
      filters: [{ path: "value", operator: "gte", value: "2000000" }],
    });
    expect(c.draft).toEqual({ text: "2", base: "2000000", from: "" });
    expect(buildThresholdChange("0", 0, "x").patch.amountDecimals).toBe(0);
  });
  it("clears the threshold when the amount is unusable", () => {
    const c = buildThresholdChange("abc", 18, "7");
    expect(c.patch.filters).toEqual([{ path: "value", operator: "exists" }]);
    expect(c.draft).toEqual({ text: "abc", base: "", from: "7" });
  });
});

describe("patch builders", () => {
  it("wires catalog keys, then prefers the contract's own topic0", () => {
    const def = {
      id: "g",
      standard: "erc20",
      chainFamily: "evm",
      topic0: "0xcat",
      programIds: ["p"],
      instructionNames: ["i"],
    } as never;
    expect(buildEventPatch("T", def, { topic0: "0xreal" })).toMatchObject({
      event: "T",
      goldrushEventId: "g",
      topic0: "0xreal",
      programId: "p",
      instructionName: "i",
    });
    expect(buildEventPatch("T", def, undefined).topic0).toBe("0xcat");
    expect(buildEventPatch("T", undefined, {})).toEqual({ event: "T" });
  });
  it("sets chain only when the suggestion has one", () => {
    const s = {
      chain: null,
      address: "0x1",
      event: "E",
      reason: "r",
      sameChain: true,
    };
    expect(buildSuggestionPatch(s)).toEqual({
      contractAddress: "0x1",
      contract: "0x1",
      event: "E",
    });
    expect(buildSuggestionPatch({ ...s, chain: "base" }).chain).toBe("base");
  });
  it("builds discovered and pasted patches, trimming pasted input", () => {
    expect(buildDiscoveredPatch({ address: "0x2" } as never)).toEqual({
      contractAddress: "0x2",
      contract: "0x2",
    });
    expect(buildPastedAddressPatch("  0x3 ")).toEqual({
      contractAddress: "0x3",
      contract: "0x3",
    });
    expect(buildPastedAddressPatch("")).toEqual({
      contractAddress: "",
      contract: "",
    });
  });
});

describe("copy and keys", () => {
  it("states the count, all vs some", () => {
    const d = { address: "a", topic0: "t", consistency: 1 };
    expect(discoveredCopy({ ...d, transactions: 5, sampled: 5 })).toMatch(
      /all 5/
    );
    expect(discoveredCopy({ ...d, transactions: 2, sampled: 5 })).toMatch(
      /2 of 5/
    );
    expect(discoveredCopy({ ...d, transactions: 0, sampled: 0 })).toMatch(
      /all 0/
    );
  });
  it("keys suggestions by chain and address", () => {
    expect(suggestionKey({ chain: null, address: "a" } as never)).toBe(":a");
    expect(suggestionKey({ chain: "c", address: "a" } as never)).toBe("c:a");
  });
});

describe("event options", () => {
  it("handles undefined events", () => {
    expect(toEventOptions(undefined)).toEqual([]);
    expect(toEventKeyMap(undefined).size).toBe(0);
  });
  it("keeps the first topic0 for a duplicated value", () => {
    const events = [
      { value: "A", label: "A", topic0: "1" },
      { value: "A", label: "A2", topic0: "2" },
    ] as never;
    expect(toEventOptions(events)).toHaveLength(2);
    expect(toEventKeyMap(events).get("A")).toEqual({ topic0: "1" });
  });
});

describe("shouldOfferInterface", () => {
  const base = {
    contractAddress: "0x",
    isFetching: false,
    presetMatch: undefined,
    source: "live" as const,
    optionCount: 2,
  };
  it("is false with no contract, while fetching, or when all is well", () => {
    expect(shouldOfferInterface({ ...base, contractAddress: "" })).toBe(false);
    expect(
      shouldOfferInterface({ ...base, isFetching: true, optionCount: 0 })
    ).toBe(false);
    expect(shouldOfferInterface(base)).toBe(false);
    expect(
      shouldOfferInterface({ ...base, presetMatch: match("confirmed") })
    ).toBe(false);
  });
  it("is true for each unreadable state", () => {
    expect(
      shouldOfferInterface({ ...base, presetMatch: match("mismatch") })
    ).toBe(true);
    expect(
      shouldOfferInterface({ ...base, presetMatch: match("unconfirmed") })
    ).toBe(true);
    expect(shouldOfferInterface({ ...base, source: "empty" })).toBe(true);
    expect(shouldOfferInterface({ ...base, optionCount: 0 })).toBe(true);
  });
});

describe("contractHintKind", () => {
  const base = {
    hasImpliedEvent: true,
    contractAddress: "0x",
    isFetching: false,
    presetMatch: undefined,
  };
  it("walks the states in order", () => {
    expect(contractHintKind({ ...base, hasImpliedEvent: false })).toBe(
      "manual"
    );
    expect(contractHintKind({ ...base, contractAddress: "" })).toBe("pick");
    expect(contractHintKind({ ...base, isFetching: true })).toBe("checking");
    expect(contractHintKind({ ...base, presetMatch: match("confirmed") })).toBe(
      "confirmed"
    );
    expect(contractHintKind({ ...base, presetMatch: match("mismatch") })).toBe(
      "mismatch"
    );
    expect(
      contractHintKind({ ...base, presetMatch: match("unconfirmed") })
    ).toBe("unconfirmed");
    expect(contractHintKind(base)).toBe("default");
  });
});

describe("event picker state", () => {
  it("picks the placeholder", () => {
    expect(eventPlaceholder("", false)).toBe("Select a contract first");
    expect(eventPlaceholder("0x", true)).toBe("Loading events…");
    expect(eventPlaceholder("0x", false)).toBe("Select event");
  });
  it("prefers the node event, then the confirmed preset's, else empty", () => {
    expect(eventSelectValue({ event: "A" }, match("confirmed"))).toBe("A");
    expect(eventSelectValue({}, match("confirmed"))).toBe("Transfer");
    expect(eventSelectValue({}, match("mismatch"))).toBe("");
    expect(eventSelectValue({}, undefined)).toBe("");
    expect(
      eventSelectValue({}, { ...match("confirmed"), resolvedEvent: null })
    ).toBe("");
  });
});
