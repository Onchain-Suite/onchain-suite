import { describe, expect, it } from "vitest";

import type { Dashboard } from "../contracts";
import { publishSummary } from "./publish";

const make = (builtIn: boolean, charts: number): Dashboard =>
  ({
    id: "d",
    name: "Overview",
    builtIn,
    charts: Array.from({ length: charts }, (_, i) => ({ id: `c${i}` })),
  }) as Dashboard;

describe("publishSummary", () => {
  it("describes a built-in tab, with any charts added to it", () => {
    expect(publishSummary(make(true, 0))).toEqual({
      what: "The Overview tab's charts",
      nothing: false,
    });
    expect(publishSummary(make(true, 2)).what).toBe(
      "The Overview tab's charts and 2 you added"
    );
  });

  it("counts a custom dashboard's charts, and blocks an empty one", () => {
    expect(publishSummary(make(false, 1))).toEqual({
      what: "1 chart",
      nothing: false,
    });
    expect(publishSummary(make(false, 0))).toEqual({
      what: "0 charts",
      nothing: true,
    });
  });
});
