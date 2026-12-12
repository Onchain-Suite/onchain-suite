import { describe, expect, it } from "vitest";

import { draftRowsToWire, wireKey, wireToDraftRows } from "./event-filter";
import type { EventWhere } from "@/automation/contracts";

const row = (path: string, value: string) => ({
  id: "r",
  path,
  op: "eq" as const,
  value,
});

describe("draftRowsToWire", () => {
  it("drops completely blank rows", () => {
    expect(draftRowsToWire([row("", ""), row("  ", " ")])).toEqual([]);
    expect(draftRowsToWire([])).toEqual([]);
  });
  it("keeps a row with only a path or only a value", () => {
    expect(draftRowsToWire([row("a", ""), row("", "1")])).toHaveLength(2);
  });
});

describe("wireToDraftRows / wireKey", () => {
  const wire: EventWhere[] = [{ path: "a", op: "eq", value: "1" }];
  it("gives each row its own id and round-trips the content", () => {
    const rows = wireToDraftRows([...wire, ...wire]);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.id).not.toBe(rows[1]?.id);
    expect(draftRowsToWire(rows.slice(0, 1))).toEqual(wire);
  });
  it("keys equal lists equally and different lists differently", () => {
    expect(wireKey(wire)).toBe(wireKey(wire.map((w) => ({ ...w }))));
    expect(wireKey(wire)).not.toBe(wireKey([]));
  });
});
