import { describe, expect, it } from "vitest";

import { defaultSelected, describeScopes } from "./scopes";

describe("describeScopes", () => {
  it("drops identity and unknown scopes, orders by area then level", () => {
    const views = describeScopes([
      "openid",
      "offline_access",
      "campaigns:send",
      "audience:read",
      "campaigns:read",
      "billing:write",
      "nonsense",
    ]);
    expect(views.map((v) => v.scope)).toEqual([
      "campaigns:read",
      "campaigns:send",
      "audience:read",
    ]);
    expect(views[1].detail).toMatch(/real people/);
  });

  it("ticks only read by default: write and send are opt-in", () => {
    const views = describeScopes([
      "campaigns:read",
      "campaigns:write",
      "campaigns:send",
    ]);
    expect([...defaultSelected(views)]).toEqual(["campaigns:read"]);
  });
});
