import { describe, expect, it } from "vitest";

import type { AudienceProfile } from "../audience.service";
import { toContactRow } from "./contact-row";

const base: AudienceProfile = {
  id: "p1",
  walletAddress: "0x1111111111111111111111111111111111111111",
};

describe("toContactRow fields", () => {
  it("carries the include=fields values onto the row", () => {
    const row = toContactRow({
      ...base,
      fields: { points: 1200, passport_status: "complete", vip: true },
    });
    expect(row.fields).toEqual({
      points: 1200,
      passport_status: "complete",
      vip: true,
    });
  });

  it("gives an empty map when an older backend sends no fields", () => {
    expect(toContactRow(base).fields).toEqual({});
  });

  it("drops values that are not scalars", () => {
    const row = toContactRow({
      ...base,
      fields: { ok: "x", nested: { a: 1 }, list: [1], nan: Number.NaN },
    });
    expect(row.fields).toEqual({ ok: "x" });
  });
});
