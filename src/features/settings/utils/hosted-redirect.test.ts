import { afterEach, describe, expect, it, vi } from "vitest";

import { currentOrigin } from "./hosted-redirect";

afterEach(() => vi.unstubAllGlobals());

describe("currentOrigin", () => {
  it("is the origin of the current page", () => {
    expect(currentOrigin()).toBe(window.location.origin);
  });

  it("is empty when there is no window (server render)", () => {
    vi.stubGlobal("window", undefined);
    expect(currentOrigin()).toBe("");
  });
});
