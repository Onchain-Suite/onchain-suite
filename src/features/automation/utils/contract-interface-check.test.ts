import { describe, expect, it } from "vitest";

import { inspectInterface, interfaceFamily } from "./contract-interface-check";

const abi = (...types: string[]) =>
  JSON.stringify(types.map((type) => ({ type, name: "X" })));

describe("interfaceFamily", () => {
  it.each([
    ["solana", "solana"],
    ["Solana-devnet", "solana"],
    ["base", "evm"],
    ["", "evm"],
  ])("%s -> %s", (chain, family) => {
    expect(interfaceFamily(chain)).toBe(family);
  });
});

describe("inspectInterface (EVM)", () => {
  it.each(["", "   \n"])("is empty for %j", (text) => {
    expect(inspectInterface(text, "evm")).toEqual({ state: "empty" });
  });

  it("counts events in an array and in {abi}", () => {
    const a = inspectInterface(abi("event", "function", "event"), "evm");
    expect(a).toMatchObject({ state: "valid", summary: "2 events found" });
    const b = inspectInterface(`{"abi": ${abi("event")}}`, "evm");
    expect(b).toMatchObject({ state: "valid", summary: "1 event found" });
  });

  it("returns the approved value, not a second parse", () => {
    const check = inspectInterface(abi("event"), "evm");
    expect(check.state === "valid" && Array.isArray(check.value)).toBe(true);
  });

  it("reads a JS literal and says it was normalised", () => {
    const check = inspectInterface(
      "export const abi = [{ type: 'event', name: 'T', },] as const;",
      "evm"
    );
    expect(check).toMatchObject({ state: "valid", normalised: true });
  });

  it("rejects a function-only ABI", () => {
    expect(inspectInterface(abi("function"), "evm")).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("no events"),
    });
  });

  it.each(["{}", '"text"', "42", "null", '{"abi": 3}'])(
    "rejects the wrong shape %s",
    (text) => {
      expect(inspectInterface(text, "evm")).toMatchObject({ state: "invalid" });
    }
  );

  it("tolerates a null entry in the array", () => {
    expect(inspectInterface('[null, {"type":"event"}]', "evm")).toMatchObject({
      state: "valid",
    });
  });

  it("reports a truncated paste as invalid with the parser's message", () => {
    const check = inspectInterface('[{"type": "event"', "evm");
    expect(check.state).toBe("invalid");
  });
});

describe("inspectInterface (Solana)", () => {
  it("counts events and instructions", () => {
    const check = inspectInterface(
      '{"events":[{}],"instructions":[{},{}]}',
      "solana"
    );
    expect(check).toMatchObject({
      state: "valid",
      summary: "1 event, 2 instructions",
    });
  });

  it("accepts an instruction-only program and unwraps {idl}", () => {
    expect(
      inspectInterface('{"idl":{"instructions":[{}]}}', "solana")
    ).toMatchObject({ state: "valid", summary: "0 events, 1 instruction" });
  });

  it("rejects an empty IDL", () => {
    expect(
      inspectInterface('{"events":[],"instructions":[]}', "solana")
    ).toMatchObject({
      state: "invalid",
      message: expect.stringContaining("no events or instructions"),
    });
  });

  it.each(["[]", "7", "null", '"x"'])("rejects %s", (text) => {
    expect(inspectInterface(text, "solana")).toMatchObject({
      state: "invalid",
    });
  });
});
