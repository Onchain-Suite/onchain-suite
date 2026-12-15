import { describe, expect, it } from "vitest";

import { builtInKinds } from "./built-in-kinds";
import { BUILT_IN_IDS } from "./dashboards";

describe("builtInKinds", () => {
  it("lists each chart type a page draws once", () => {
    for (const id of BUILT_IN_IDS) {
      const kinds = builtInKinds(id);
      expect(new Set(kinds).size).toBe(kinds.length);
    }
  });

  it("names something for the page that is mostly charts", () => {
    expect(builtInKinds("overview").length).toBeGreaterThan(0);
  });
});
